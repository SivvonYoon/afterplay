# Artwork and type

The renderer uses local, grid-aligned versions of the following assets. The SVG exports contain geometry and text descriptions. Rendering a card makes no requests to icon or font services.

| Source | Contents | Terms |
| --- | --- | --- |
| [Skill Icons](https://github.com/tandpfun/skill-icons/tree/main/icons) | ROS, CPP, Python, Matlab, PyTorch, TensorFlow, Anaconda, C, Java, Kotlin, MySQL, Linux, Git, Github, Notion and Discord | [MIT](licenses/Skill-Icons.txt) |
| [Devicon](https://github.com/devicons/devicon/tree/master/icons) | NumPy, Jupyter and Slack original marks | [MIT](licenses/Devicon.txt) |
| [Simple Icons](https://simpleicons.org/) | NVIDIA mark for Jetson Orin | [CC0](licenses/Simple-Icons.txt) |
| [Pixelarticons v1.8.1](https://github.com/halfmage/pixelarticons/tree/v1.8.1/svg) | Gamepad, heart, trophy, grid, code and chevron | [MIT](licenses/Pixelarticons.txt) |
| [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji/tree/main/assets/Ringed%20planet) | Ringed planet, color | [MIT](licenses/Fluent-Emoji.txt) |
| [Motive Originals](https://freeicon.dev/icons/gyeongbokgung-gate-draw/) | Gyeongbokgung palace gate. The path was sampled on a 48 × 48 grid and the roof, pillars, masonry and arches were colored separately. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Galmuri](https://github.com/quiple/galmuri) | Galmuri11 at its native 12-pixel size for the bilingual display name | [OFL](licenses/Galmuri.txt) |
| [Tiny5](https://github.com/google/fonts/tree/main/ofl/tiny5) and [Silkscreen](https://github.com/google/fonts/tree/main/ofl/silkscreen) | Printable ASCII glyphs at the fonts' native pixel step | [Tiny5 OFL](licenses/Tiny5.txt) · [Silkscreen OFL](licenses/Silkscreen.txt) |

The bundled icon paths are compact horizontal pixel runs sampled from the source graphics. The tile backgrounds and palette are adapted for the dark panel. The type table contains rasterized glyph rows. ROS and ROS 2 share a slot. Brand names and marks identify the tools shown and belong to their respective owners.

## Seasonal calendar

The seasonal details are visual interpretations. The time table covers local dates in 2025–2100, with the previous year's winter solstice included for January. Each row contains 24 UTC minute timestamps starting at solar longitude 285° and advancing in 15° steps. The data was calculated offline with [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) using `SearchSunLongitude`. No astronomy package runs in the workflow.

For 2026–2028, all 72 local dates were checked against the Korea Astronomy and Space Science Institute's [2026](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2026), [2027](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2027) and [2028](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2028) calendars. These three rows use the published minute values. Other years are astronomical estimates.
