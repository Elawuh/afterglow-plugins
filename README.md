# Afterglow Plugins

One link for the FFXIV plugins made in our community.

Add this in `/xlsettings` > Experimental > Custom Plugin Repositories, then install what you like from `/xlplugins`:

```
https://raw.githubusercontent.com/elawuh/afterglow-plugins/main/repo.json
```

<!-- plugins -->
| | Plugin | By | Version | |
|---|---|---|---|---|
| <img src="https://raw.githubusercontent.com/elawuh/Murmur/main/Murmur/images/icon.png" width="40" alt=""> | [Murmur](https://github.com/elawuh/Murmur) | elawuh | 0.6.4 | A small chat window with tabs and popouts |
| <img src="https://raw.githubusercontent.com/SnomPaw/Spotter/main/Spotter/images/icon.png" width="40" alt=""> | [Spotter](https://github.com/SnomPaw/Spotter) | Snom | 1.33.1 | See who is around you, and who targets you |
| <img src="https://raw.githubusercontent.com/SnomPaw/SkinCensorSync/main/SkinCensorSync/images/icon.png" width="40" alt=""> | [Skin Censor Sync](https://github.com/SnomPaw/SkinCensorSync) | Snom &#38; Chocomisu | 1.1.4 | Censors your skin, for you and your pairs |
| <img src="https://raw.githubusercontent.com/arikirino/Babel/main/assets/icon.png" width="40" alt=""> | [Babel](https://github.com/arikirino/Babel) | ari | 0.13.6 | Chat and Party Finder translator for FFXIV |
| <img src="https://raw.githubusercontent.com/arikirino/CherryPie/master/CherryPie/Media/icon.png" width="40" alt=""> | [Cherry Pie](https://github.com/arikirino/CherryPie) | ari (forked from Tischel's TPie) | 1.10.2 | Radial and grid hotbars for FFXIV |
|  | [Idle Pocket](https://github.com/Nainaiowo/IdlePocket) | Chocomisu | 2.1.1 | Choose your poses and dances, and give them faces |
| <img src="https://raw.githubusercontent.com/arikirino/Swapperino/main/assets/icon.png" width="40" alt=""> | [Swapperino](https://github.com/arikirino/Swapperino) | ari | 0.3.1 | Swap all the gear or emotes in a Penumbra mod at once |
| <img src="https://raw.githubusercontent.com/arikirino/Chat-2.1/main/ChatTwo/images/icon.png" width="40" alt=""> | [Chat 2.1](https://github.com/arikirino/Chat-2.1) | ari (forked from Infi and Anna's Chat 2) | 1.46.0 | Performance-tuned fork of Chat 2 with faster rendering, lower memory use, and one-click import |
<!-- /plugins -->

Downloads come straight from each author. Report problems on the plugin's own page.

Already have one of them from its own link? That keeps working. A plugin updates from the link it was installed from.

## Adding a plugin

For collaborators. The plugin needs its own public repo.json and a release with its zip, both on GitHub. Ask its author first if it isn't yours.

1. Open [sources.json](sources.json) and click the pencil.
2. Add a block at the end of the list, with a comma after the one before it:

   ```json
   {
     "name": "MyPlugin",
     "github": "me/MyPlugin",
     "list": "https://raw.githubusercontent.com/me/MyPlugin/main/repo.json"
   }
   ```

   - `name`: the `InternalName` in its repo.json, exactly as written there
   - `github`: the owner and repo its downloads come from
   - `list`: the link people would otherwise add to Dalamud
3. Commit to `main`. The updater starts by itself and takes about a minute.
4. Check the run under [Actions](../../actions). A plugin that can't be used gets a yellow warning with the reason. One that worked is in the table above.

To remove a plugin, delete its block.

## Updates

New releases are picked up every hour. To do it now, open [Update](../../actions/workflows/update.yml) under Actions and click **Run workflow**.

Don't edit repo.json or the table, they are overwritten.
