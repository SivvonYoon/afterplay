# afterplay

A pixel-art status screen for a GitHub profile. One SVG for desktop, another for phones. Both contain the same public counts and skills.

<picture>
  <source media="(max-width: 620px)" srcset="./cards/mobile.svg">
  <img alt="Afterplay profile preview for SivvonYoon, with a skill inventory and public GitHub statistics" src="./cards/desktop.svg" width="100%">
</picture>

[한국어](#한국어) · [English](#english) · [Artwork credits](ARTWORK.md)

## 한국어

기술은 인벤토리에, GitHub 공개 활동은 결과 화면에 담는다. 별도 서버와 런타임 패키지 없이 Node.js 22 이상으로 실행할 수 있다.

1. `profile.json`에 GitHub 사용자명, 표시할 이름, 관심 분야와 기술 목록을 적는다. 내장 글꼴은 영문과 숫자, 기본 기호를 지원한다. 기술 ID는 [목록](screen.mjs)의 `inventoryNames`를 참고한다.
2. `node --test`로 검사하고 `node build.mjs`로 그림 두 장을 만든다.
3. 아래 예제의 소유자와 브랜치를 자신의 저장소에 맞춰 프로필 README에 넣는다. [Actions에서 수동 실행](../../actions/workflows/refresh.yml)으로 최신 수치를 반영할 수 있다.

공개 저장소 수에는 포크가 포함된다. 커밋은 GitHub 공개 커밋 검색에서 작성자 계정으로 검색된 건수다. 언어 막대는 포크와 주 언어가 없는 저장소를 제외한 뒤, 주 언어별 저장소 수를 센다. 최대 세 언어를 표시하며 오른쪽 숫자는 저장소 수다. 팔로워는 공개 프로필 기준이다. 읽는 도중 목록이 바뀌거나 API가 불완전한 결과를 돌려주면 기존 그림을 유지한다.

## English

Set the account, display name, focus lines and skill IDs in [profile.json](profile.json). Labels use printable ASCII. Use Node.js 22 or later. The project has no runtime dependencies.

```sh
node --test
node build.mjs
```

The build uses anonymous GitHub requests. It stores no API responses, repository names, commit messages or credentials. The Actions workflow uses the repository token only for checkout and publishing the two cards when their contents change. Use [Run workflow](../../actions/workflows/refresh.yml) to refresh them.

The repo count includes public forks. Commits are the [public search](https://docs.github.com/en/rest/search/search#search-commits) total for the author. This can differ from the contribution calendar. Followers come from the public user profile. The language bars show the share of original public repositories with each primary language, excluding unclassified repositories. The three most common languages are shown with repository counts. An API error or incomplete result leaves the last successful cards in place.

### Embed

```html
<picture>
  <source media="(max-width: 620px)" srcset="https://raw.githubusercontent.com/SivvonYoon/afterplay/main/cards/mobile.svg">
  <img alt="Pixel profile for SivvonYoon" src="https://raw.githubusercontent.com/SivvonYoon/afterplay/main/cards/desktop.svg" width="100%">
</picture>
```

### Use the renderer

```js
import { publicStats, readProfile, renderCard } from './index.mjs';

const profile = readProfile();
const stats = await publicStats(profile.login);
const svg = renderCard(profile, stats, 'desktop');
```

The renderer also accepts a local object with `repos`, `commits`, `followers`, `since` and `languages` as a sorted array of language and count pairs. See [tests](test/profile.test.mjs) for a complete offline example.
