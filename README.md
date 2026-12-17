# SMASHER V4.1 — adaptive desktop (960px and wider) and original mobile layout

## Files
- index.html: game markup and entry page
- smasher.css: all game styles
- smasher.js: complete game logic, Canvas renderer, Web Audio engine, fairness and UI

## Publish with GitHub
1. Extract this ZIP.
2. Upload the three files to the same directory in your repository and commit.
3. Publish using your static website host (HTTPS). No build step or npm install.
4. Visit index.html (or the directory's URL).
The responsive version automatically selects desktop/mobile at the 960px breakpoint. Use it for one website serving phones and desktops. The mobile-only version is an alternative, not a dependency.

## Integrate into an existing website
Place the files together in a subdirectory such as /games/smasher/ on your site. Link to that directory or embed it in an iframe:
<iframe src="/games/smasher/" title="SMASHER" style="width:100%;height:90dvh;border:0;" allow="autoplay"></iframe>

An embedded game uses the iframe's own viewport width for responsive layout. Use a full-width frame or open the standalone game page on mobile for its original portrait layout. Serve over HTTPS for Web Crypto support.

## Important
This is the local demo prototype, not a production real-money backend. Balances, fairness seeds, and leaderboards are local/demo data. No changes were made to the original JavaScript or CSS; they were simply extracted into external files. Original audio behavior is unchanged.
