# 그림과 글꼴 · Artwork and type

| 대상 · Scope | 한국어 | English |
| --- | --- | --- |
| 프로그램 · Software | SivvonYoon의 소스 코드와 사용 문서는 [MIT](LICENSE)로 배포한다. 재배포할 때 저작권과 허가 고지를 유지한다. | Original code and documentation are available under [MIT](LICENSE). Keep the copyright and permission notice. |
| 직접 그린 도트 · Original pixel art | © 2026 SivvonYoon. 직접 그린 그림과 애니메이션 프레임은 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.ko)이다. 제작자, 출처, 라이선스와 수정 여부를 밝히면 상업적으로도 쓰거나 바꿀 수 있다. | © 2026 SivvonYoon. The original artwork and animation frames are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). You may adapt and reuse them commercially. Credit the creator, link the source and license, and indicate changes. |
| 외부 자료 · Third-party material | 아래 자료의 원래 조건을 각각 지킨다. 해태 각색은 CC BY-SA 4.0, 박물관 자료는 표시된 출처별 조건, 글꼴과 로고는 개별 고지를 따른다. 프로필 정보와 상표에 대한 권리는 별도다. | The terms below still apply to each component, including the CC BY-SA 4.0 Haetae adaptation, museum works, fonts and icons. This grant does not cover personal data or trademark rights. |

**표기 예시 · Credit example**

> [afterplay](https://github.com/SivvonYoon/afterplay) pixel art © 2026 SivvonYoon · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [Additional credits](https://github.com/SivvonYoon/afterplay/blob/main/ARTWORK.md)

색을 바꿨다면 예시에 “색상 변경”을 덧붙인다. 여러 작품을 합친 카드에는 해당 작품의 출처도 남긴다.

If you changed colors, add “Colors modified” to the example. Retain the applicable credits when sharing a composite card.

## 소스별 조건 · Source notices

The renderer uses local, grid-aligned versions of the following assets. The SVG exports contain geometry and text descriptions. Rendering a card makes no requests to icon or font services.

| Source | Contents | Terms |
| --- | --- | --- |
| [GitHub Readme Stats](https://github.com/anuraghazra/github-readme-stats/blob/master/src/calculateRank.js) | Adapted rank thresholds and medians | [MIT](licenses/github-readme-stats.txt) |
| [Skill Icons](https://github.com/tandpfun/skill-icons/tree/7f7e691e71aec64e8354bf697835e009d1ad80f8/icons) | Skill Icons marks including the language, IDE, design and cloud tools in the [catalog](SKILLS.md) | [MIT](licenses/Skill-Icons.txt) |
| [Devicon](https://github.com/devicons/devicon/tree/32fe1d3b3f36ad11f90ab94f7db59738139c2bf6/icons) | Additional marks including NumPy, Jupyter, Slack, pandas, Playwright, Xcode and Matplotlib | [MIT](licenses/Devicon.txt) |
| [Simple Icons](https://simpleicons.org/) | NVIDIA mark for Jetson Orin | [CC0](licenses/Simple-Icons.txt) |
| [Pixelarticons v1.8.1](https://github.com/halfmage/pixelarticons/tree/v1.8.1/svg) | Gamepad, heart, trophy, grid, code and chevron | [MIT](licenses/Pixelarticons.txt) |
| [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji/tree/main/assets/Ringed%20planet) | Ringed planet, color | [MIT](licenses/Fluent-Emoji.txt) |
| [Motive Originals](https://freeicon.dev/icons/gyeongbokgung-gate-draw/) | Gyeongbokgung palace gate. The path was sampled on a 48 × 48 grid and the roof, pillars, masonry and arches were colored separately. | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Galmuri](https://github.com/quiple/galmuri) | Galmuri11 and Galmuri11 Bold, both at the native 12-pixel size. The packed table covers all 11,172 modern Hangul syllables and 51 compatibility jamo. | [OFL](licenses/Galmuri.txt) |
| [Tiny5](https://github.com/google/fonts/tree/main/ofl/tiny5) and [Silkscreen](https://github.com/google/fonts/tree/main/ofl/silkscreen) | Printable ASCII glyphs at the fonts' native pixel step | [Tiny5 OFL](licenses/Tiny5.txt) · [Silkscreen OFL](licenses/Silkscreen.txt) |

The bundled icon paths are compact horizontal pixel runs sampled from the source graphics. The tile backgrounds and palette are adapted for the dark panel. The type table contains rasterized glyph rows. ROS and ROS 2 share a slot. Brand names and marks identify the tools shown and belong to their respective owners.

[Ten original pictograms](scripts/pixel-tools.mjs) stand for MediaPipe, Pillow, sharp, Canvas, Shell, SQL, FFmpeg, SciPy, CUDA and ONNX. These symbols illustrate the tools without reproducing official logos. To rebuild the custom marks and the six full pages plus the remaining icons, run `node scripts/pixel-tools.mjs` and `node scripts/skill-gallery.mjs`.

The two tables in [art/hangul.json](art/hangul.json) include the source font checksums. Maintainers with Pillow and the original Galmuri fonts can regenerate them using `python scripts/pack-hangul.py Galmuri11.ttf Galmuri11-Bold.ttf`. Normal builds read the local tables directly. Only the glyphs used on the card leave the renderer.

## Korean motifs

The images use a 48 × 48 grid. The shapes, palettes and animation frames were adapted for this display. The positions in the calendar are artistic choices. The individual sources and licenses below apply to their respective artwork.

| Motif | Artwork and terms |
| --- | --- |
| Folk tiger and magpie | Anonymous Korean paintings [Tiger and magpie](https://commons.wikimedia.org/wiki/File:Minhwa-Tiger_and_magpie-03.jpg) and [Magpie in a tree](https://commons.wikimedia.org/wiki/File:Minhwa-Tiger_and_magpie-043.jpg), public domain. The tiger wears a small gat and holds a pipe. The curls in the smoke draw on the [한국문화정보원 문화포털 구름문](https://www.culture.go.kr/portal/cltKnw/dsignPtt/userView.do?did=36936&menuNo=200057&seq=2051). |
| Sun, moon, peaks and dancheong | [Irworobongdo](https://commons.wikimedia.org/wiki/File:Irworobongdo.jpg) and a [Gyotaejeon ceiling pattern](https://commons.wikimedia.org/wiki/File:B004636_2_%EA%B2%BD%EB%B3%B5%EA%B6%81%EA%B5%90%ED%83%9C%EC%A0%84%EC%B2%9C%EC%A0%95%EB%AC%B8%EC%96%91.jpg), public domain. The mountain scene also has an autumn palette. |
| Haetae | Adapted from [Haetae statue in front of Gwanghwamun in 2026](https://commons.wikimedia.org/wiki/File:Haetae_statue_in_front_of_Gwanghwamun_in_2026.jpg) by Sadopaul. The grid rendition of this statue and its coloring are licensed under the same [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) license. |
| Bowls, jars and roof tiles | The Met [Goryeo maebyeong](https://commons.wikimedia.org/wiki/File:%EC%B2%AD%EC%9E%90_%EC%83%81%EA%B0%90_%EA%B5%AC%EB%A6%84_%ED%95%99_%EB%AC%B4%EB%8A%AC_%EB%A7%A4%EB%B3%91_%EA%B3%A0%EB%A0%A4-%E9%9D%91%E7%A3%81%E8%B1%A1%E5%B5%8C%E9%9B%B2%E9%B6%B4%E6%96%87%E6%A2%85%E7%94%81_%E9%AB%98%E9%BA%97-Maebyeong_decorated_with_cranes_and_clouds_MET_DP240197.jpg) and [Joseon moon jar](https://commons.wikimedia.org/wiki/File:%EB%B0%B1%EC%9E%90_%EB%8B%AC%ED%95%AD%EC%95%84%EB%A6%AC_%EC%A1%B0%EC%84%A0-%E7%99%BD%E7%A3%81%E5%A3%BA_%E6%9C%9D%E9%AE%AE-Moon_Jar_MET_DP231897.jpg), Hiart’s [celadon cup and stand](https://commons.wikimedia.org/wiki/File:Cup_and_stand_from_Korea,_late_12th_century,_stoneware_with_celadon_glaze,_HAA.JPG) and Gary Todd’s [lotus tile](https://commons.wikimedia.org/wiki/File:Pottery_Lotus_Roof_Tile,_Later_Baekje,_c._900_%2817698391908%29.jpg), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). |
| Embroidery and lacquer | The Met Open Access collection. [Crane badge](https://www.metmuseum.org/art/collection/search/49599), [peonies and butterflies](https://www.metmuseum.org/art/collection/search/45063) and [inlaid case](https://www.metmuseum.org/art/collection/search/40524), public domain. |
| Moon and harvest | NASA [Apollo 11 moon](https://commons.wikimedia.org/wiki/File:AS11-44-6667_-_Full_Moon_Photographed_From_Apollo_11_Spacecraft.jpg), public domain. [Songpyeon](https://commons.wikimedia.org/wiki/File:Songpyeon.jpg) by wizdata, CC0. The rabbits refer to the [National Museum of Korea’s moon rabbit exhibition](https://www.museum.go.kr/MUSEUM/contents/M0202010000.do?exhiSpThemId=1063742&listType=&menuId=current&schM=view). |
| Household and holiday objects | Motive Originals [Korea collection](https://freeicon.dev/themes/korea/), CC0. Adapted forms include a fan, a lantern, a hanok, jars, a flag, a hibiscus and rice bowls. |

The following museum objects were adapted to the pixel grid under [공공누리 제1유형 · Korea Open Government License Type 1](https://www.kogl.or.kr/info/licenseType1.do). Details, colors and motion were drawn for this project.

- 국립경주박물관 [경주 얼굴무늬 수막새](https://gyeongju.museum.go.kr/kor/html/sub04/0402.html?mng_no=395&mode=V) · Gyeongju National Museum, smiling face roof-end tile.
- 국립중앙박물관 [운혜](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=110025&schM=view), [밀화신선도 노리개](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=211252&schM=view), [두루주머니](https://www.museum.go.kr/MUSEUM/contents/M0502000000.do?relicId=35835898&schM=view) · National Museum of Korea, embroidered shoes, pendant and pouch.

## Seasonal calendar

The seasonal details are visual interpretations. The time table covers local dates in 2025–2100, with the previous year's winter solstice included for January. Each row contains 24 UTC minute timestamps starting at solar longitude 285° and advancing in 15° steps. The data was calculated offline with [Astronomy Engine 2.1.19](https://github.com/cosinekitty/astronomy) using `SearchSunLongitude`. No astronomy package runs in the workflow.

For 2026–2028, all 72 local dates were checked against the Korea Astronomy and Space Science Institute's [2026](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2026), [2027](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2027) and [2028](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2028) calendars. These three rows use the published minute values. Other years are astronomical estimates.

The profile uses the selected civil date and Node’s Korean Dangi calendar. [Hansik](https://encykorea.aks.ac.kr/Article/E0061793) is computed from the previous winter solstice. The [public holiday list](https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lsJoLnkSeq=1033029173) distinguishes recurring public holidays from cultural observances. The 2025–2028 supplement uses the Korea Astronomy and Space Science Institute’s [calendar data](https://astro.kasi.re.kr/kor/life/post/calendarData?search_year=2025) and published updates for [Labor Day](https://www.korea.kr/news/policyNewsView.do?newsId=148962129) and [Constitution Day](https://www.korea.kr/news/policyNewsView.do?newsId=148959009).

The [Chilseok scene](art/stories.mjs) draws on the [legend of crows and magpies](https://encykorea.aks.ac.kr/Article/E0011213) forming a bridge across the Milky Way. The clothes, birds and meeting are original pixel drawings.

The March 1 and August 15 flags share a 48 × 32 pixel design. The taegeuk uses two opposing arcs on the diagonal. The four trigrams are Geon (upper left), Gam (upper right), Ri (lower left) and Gon (lower right). See the [Korean Ministry of the Interior and Safety’s flag guide](https://www.mois.go.kr/chd/sub/a05/birth/screen.do). The hoist stays fixed as the projected cloth folds towards the free edge. Each printed symbol moves with the cloth as one intact group of dots. Animated particles stay outside the cloth.

The two pages for Hangeul Day use hand-drawn grid lettering. The left syllable ᄒᆞᆫ places [arae-a (ㆍ)](https://encykorea.aks.ac.kr/Article/E0070796) between ㅎ and ㄴ. The right page reads 글. The animation uses the same glyphs even when a viewer has no old Hangul font.
