import {readFileSync} from 'node:fs';

// Symbols are design choices. The first 24 positions follow solar longitude
// from Sohan. A fixed or lunar occasion temporarily takes the same slot.
export const symbols=Object.freeze([
  'crane','tiger','shoes','smile','drum','peaks','peony','teacup',
  'dancheong','norigae','bap','haetae','lotus','fan','hibiscus','lantern',
  'celadon','moonjar','autumn','nacre','onggi','magpie','gate','patjuk'
]);

// Korean label, compact English caption, weather borrowed from a solar term.
export const occasions=Object.freeze({
  dawn:['새해','New Year',23], pouch:['설날','Seollal',0], daeboreum:['정월대보름','Full moon',23],
  independence:['삼일절','March First',2], hansik:['한식','Hansik',5], work:['노동절','Labor Day',6],
  children:['어린이날',"Children's Day",5], carnation:['감사의 날','Parents',5], lotusLight:['부처님오신날','Buddha',6],
  dano:['단오','Dano',10], memorial:['현충일','Memorial',20], constitution:['제헌절','Constitution',6],
  bridge:['칠석','Chilseok',16], liberation:['광복절','Liberation',14], harvest:['추석','Chuseok',16],
  founding:['개천절','Foundation',14], hangul:['한글날','Hangeul',15], winterTree:['성탄절','Christmas',22],
  vote:['선거일','Election',6], childrenLotus:['연과 연등','Kite & lotus',5],
  harvestFounding:['추석·개천절','Moon & peaks',16]
});

const fixed={
  '01-01':'dawn','03-01':'independence','05-01':'work','05-05':'children',
  '05-08':'carnation','05-15':'carnation','06-06':'memorial','07-17':'constitution',
  '08-15':'liberation','10-03':'founding','10-09':'hangul','12-25':'winterTree'
};
const lunar={'1-1':'pouch','1-15':'daeboreum','4-8':'lotusLight','5-5':'dano','7-7':'bridge','8-15':'harvest'};
const observed=JSON.parse(readFileSync(new URL('./art/observed.json',import.meta.url),'utf8'));

// Convert the selected civil date at noon in Seoul. Using the Chinese calendar
// or a Gregorian anniversary would miss Korean dates such as Seollal in 2027.
const dangi=new Intl.DateTimeFormat('ko-KR-u-ca-dangi',{timeZone:'Asia/Seoul',month:'numeric',day:'numeric'});
if(dangi.resolvedOptions().calendar!=='dangi') throw new Error('Korean lunar calendar requires full ICU');
export function lunarDate(koreanNoon) {
  const parts=dangi.formatToParts(koreanNoon);
  return ['month','day'].map(unit=>parts.find(p=>p.type===unit).value).join('-');
}
export function occasionOn(day) {
  const noon=Date.parse(day+'T03:00:00Z'), mmdd=day.slice(5);
  const regular=fixed[mmdd], holiday=lunar[lunarDate(noon)];
  if(regular==='children' && holiday==='lotusLight') return 'childrenLotus';
  if(regular==='founding' && holiday==='harvest') return 'harvestFounding';
  if(regular==='memorial')return regular;
  if(holiday)return holiday;
  if(regular)return regular;
  if(Object.hasOwn(observed,day))return observed[day];
  for(const adjacent of [noon-86400000,noon+86400000]) {
    const nearby=lunar[lunarDate(adjacent)];
    if(nearby==='pouch'||nearby==='harvest')return nearby;
  }
  return null;
}
