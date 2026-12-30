import { test } from "node:test";
import assert from "node:assert/strict";
import { refresh, table } from "./update.mjs";

const source = { name: "Lamp", github: "someone/Lamp", list: "https://example.com/lamp.json" };
const zip = "https://github.com/someone/Lamp/releases/download/v2/latest.zip";
const lamp = (version, more = {}) => ({
  Name: "Lamp", InternalName: "Lamp", AssemblyVersion: version, DalamudApiLevel: 15,
  DownloadLinkInstall: zip, DownloadLinkUpdate: zip, ...more,
});
const web = (list, file = 200, status = 200) => async (url, method) =>
  method === "HEAD" ? new Response(null, { status: file }) : new Response(typeof list === "string" ? list : JSON.stringify(list), { status });
const old = lamp("1.0.0.0");
const run = (get, before = [old], sources = [source]) => refresh(sources, before, get);

test("takes a new version", async () => {
  const { list, notes } = await run(web([lamp("2.0.0.0")]));
  assert.equal(list[0].AssemblyVersion, "2.0.0.0");
  assert.deepEqual(notes, ["Lamp: 1.0.0.0 -> 2.0.0.0"]);
});

test("reads a list that is one entry, or starts with a byte order mark", async () => {
  assert.equal((await run(web("\uFEFF" + JSON.stringify(lamp("2.0.0.0"))))).list[0].AssemblyVersion, "2.0.0.0");
});

test("a download count alone changes nothing", async () => {
  const { list, notes } = await run(web([lamp("1.0.0.0", { DownloadCount: 7 })]));
  assert.deepEqual(list, [old]);
  assert.deepEqual(notes, []);
});

const bad = {
  "a list that is gone": web([], 200, 404),
  "a list that isn't JSON": web("<html>"),
  "an empty list": web([]),
  "another plugin's name": web([lamp("2.0.0.0", { InternalName: "Other" })]),
  "a download that is gone": web([lamp("2.0.0.0")], 404),
  "a download from someone else": web([lamp("2.0.0.0", { DownloadLinkUpdate: "https://github.com/other/Lamp/releases/download/v2/latest.zip" })]),
  "a testing download from elsewhere": web([lamp("2.0.0.0", { DownloadLinkTesting: "https://example.com/a.zip" })]),
  "a link that climbs out": web([lamp("2.0.0.0", { DownloadLinkInstall: "https://github.com/someone/Lamp/releases/../../../other/a.zip" })]),
  "no download at all": web([lamp("2.0.0.0", { DownloadLinkInstall: undefined })]),
  "a version that isn't one": web([lamp("2.0\n::error::x")]),
  "no connection": async () => { throw new Error("no connection"); },
};
for (const [what, get] of Object.entries(bad))
  test(`${what} keeps the old entry`, async () => {
    const { list, notes } = await run(get);
    assert.deepEqual(list, [old]);
    assert.match(notes[0], /^::warning::Lamp: .*stays at 1\.0\.0\.0$/);
    assert.deepEqual((await run(get, [])).list, []);
  });

test("one broken list leaves the others alone, in order", async () => {
  const b = { name: "Book", github: "someone/Book", list: "https://example.com/book.json" };
  const get = async (url, method) => (url === b.list ? new Response("", { status: 500 }) : web([lamp("2.0.0.0")])(url, method));
  const book = { ...old, Name: "Book", InternalName: "Book" };
  const { list } = await run(get, [old, book], [b, source]);
  assert.deepEqual(list.map(p => `${p.InternalName} ${p.AssemblyVersion}`), ["Book 1.0.0.0", "Lamp 2.0.0.0"]);
});

test("the readme lists what is in the list, and keeps the rest", () => {
  const readme = "# Hi\n\n<!-- plugins -->\nold\n<!-- /plugins -->\n\nBye\n";
  const now = table(readme, [lamp("1.0", { Author: "someone", Punchline: "Lights\nthe way." })], [source]);
  assert.equal(
    now,
    "# Hi\n\n<!-- plugins -->\n| | Plugin | By | Version | |\n|---|---|---|---|---|\n|  | [Lamp](https://github.com/someone/Lamp) | someone | 1.0 | Lights the way |\n<!-- /plugins -->\n\nBye\n"
  );
  assert.equal(table(now, [], []).includes("Lamp"), false);
  assert.equal(table("no table", [old], [source]), "no table");
});

test("the readme has the version, short", () => {
  for (const [version, shown] of [["0.1.15.0", "0.1.15"], ["1.1.3.2", "1.1.3.2"], ["2.0", "2.0"], ["1.0.0", "1.0.0"]])
    assert.match(table("<!-- plugins --><!-- /plugins -->", [lamp(version)], [source]), new RegExp(`\\| ${shown.replaceAll(".", "\\.")} \\|`));
});

test("what an author writes stays plain text in the readme", () => {
  const mean = "a | b [x](https://bad.example) <img src=x> <!-- /plugins --> @someone https://bad.example";
  const now = table("<!-- plugins --><!-- /plugins -->", [lamp("1.0", { Punchline: mean })], [source]);
  const row = now.split("\n")[3];
  assert.equal(row.split("|").length, 7);
  assert.doesNotMatch(row.slice(row.indexOf("a &")), /[[\]<>@]|:\/\//);
});

test("an icon is only shown from the author's own repo", () => {
  const shown = IconUrl => /<img[^>]*>/.exec(table("<!-- plugins --><!-- /plugins -->", [lamp("1.0", { IconUrl })], [source]))?.[0];
  const own = "https://raw.githubusercontent.com/someone/Lamp/main/icon.png";
  assert.equal(shown(own), `<img src="${own}" width="40" alt="">`);
  for (const url of [
    undefined, "", "icon.png", "https://example.com/icon.png", "https://raw.githubusercontent.com/other/Lamp/main/icon.png",
    "https://raw.githubusercontent.com/someone/Lamp/../../other/x/icon.png", own + '" onerror="x', own + "?a=1&b=2", own + " | x",
  ])
    assert.equal(shown(url), undefined, url);
});

test("a plugin taken off the sources leaves the list", async () => {
  assert.deepEqual((await run(web([]), [old], [])).list, []);
});
