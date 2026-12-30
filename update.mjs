// Builds repo.json from each author's own list. An entry that can't be used leaves the last good one in place.
import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const links = ["DownloadLinkInstall", "DownloadLinkUpdate", "DownloadLinkTesting"];

const get = (url, method = "GET") => fetch(url, { method, signal: AbortSignal.timeout(20_000) });

async function read(source, get) {
  const reply = await get(source.list);
  if (!reply.ok) throw new Error(`the list answered ${reply.status}`);
  const all = [JSON.parse((await reply.text()).replace(/^\uFEFF/, ""))].flat();
  const plugin = all.find(p => p?.InternalName === source.name);
  if (!plugin) throw new Error("it isn't in its own list");
  if (typeof plugin.Name !== "string" || !plugin.Name) throw new Error("it has no name");
  if (!/^\d+(\.\d+){1,3}$/.test(plugin.AssemblyVersion)) throw new Error("its version isn't one");
  if (!Number.isInteger(plugin.DalamudApiLevel)) throw new Error("it has no API level");

  // Only from the author's own releases, whatever their list says.
  const home = `https://github.com/${source.github}/releases/`.toLowerCase();
  const used = links.filter(l => plugin[l]);
  if (!plugin.DownloadLinkInstall || !plugin.DownloadLinkUpdate) throw new Error("a download link is missing");
  for (const l of used)
    if (!URL.canParse(plugin[l]) || !new URL(plugin[l]).href.toLowerCase().startsWith(home))
      throw new Error(`${l} isn't one of ${source.github}'s releases`);
  for (const url of new Set(used.map(l => plugin[l]))) {
    const file = await get(url, "HEAD");
    if (!file.ok) throw new Error(`the download answered ${file.status}`);
  }
  return plugin;
}

// The download count alone is no reason for a new version of the list.
const same = (a, b) => JSON.stringify({ ...a, DownloadCount: 0 }) === JSON.stringify({ ...b, DownloadCount: 0 });

export async function refresh(sources, before, fetcher = get) {
  const notes = [];
  const list = await Promise.all(
    sources.map(async source => {
      const old = before.find(p => p.InternalName === source.name);
      try {
        const now = await read(source, fetcher);
        if (old && same(old, now)) return old;
        notes.push(`${source.name}: ${old?.AssemblyVersion ?? "new"} -> ${now.AssemblyVersion}`);
        return now;
      } catch (e) {
        notes.push(`::warning::${source.name}: ${e.message}, ${old ? `stays at ${old.AssemblyVersion}` : "left out"}`);
        return old;
      }
    })
  );
  return { list: list.filter(Boolean), notes };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = name => new URL(name, import.meta.url);
  const load = async name => JSON.parse(await readFile(file(name), "utf8"));
  const before = await load("repo.json").catch(e => {
    if (e.code === "ENOENT") return [];
    throw e;
  });
  const { list, notes } = await refresh(await load("sources.json"), before);
  await writeFile(file("repo.json"), JSON.stringify(list, null, 2) + "\n");
  console.log(notes.join("\n") || "Nothing new");
}
