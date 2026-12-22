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
  dawn:['새해',"New Year's Day",23], pouch:['설날','Seollal',0], daeboreum:['정월대보름','Daeboreum',23],
  independence:['삼일절','March First',2], hansik:['한식','Hansik',5], work:['노동절','Labor Day',6],
  children:['어린이날',"Children's Day",5], carnation:['어버이날',"Parents' Day",5],
  teachers:['스승의 날',"Teachers' Day",5], lotusLight:['부처님오신날',"Buddha's Birthday",6],
  dano:['단오','Dano',10], memorial:['현충일','Memorial Day',20], constitution:['제헌절','Constitution Day',6],
  bridge:['칠석','Chilseok',16], liberation:['광복절','Liberation Day',14], harvest:['추석','Chuseok',16],
  founding:['개천절','Foundation Day',14], hangul:['한글날','Hangeul Day',15], winterTree:['성탄절','Christmas',22],
  childrenLotus:['연과 연등','Kite & lotus',5],
  harvestFounding:['추석·개천절','Moon & peaks',16]
});

export const categories=Object.freeze({
  dawn:'holidays',pouch:'holidays',independence:'holidays',work:'holidays',children:'holidays',
  lotusLight:'holidays',memorial:'holidays',constitution:'holidays',liberation:'holidays',
  harvest:'holidays',founding:'holidays',hangul:'holidays',winterTree:'holidays',
  daeboreum:'customs',hansik:'customs',carnation:'customs',teachers:'customs',dano:'customs',bridge:'customs'
});

const fixed={
  '01-01':'dawn','03-01':'independence','05-01':'work','05-05':'children',
  '05-08':'carnation','05-15':'teachers','06-06':'memorial','07-17':'constitution',
  '08-15':'liberation','10-03':'founding','10-09':'hangul','12-25':'winterTree'
};
const lunar={'1-1':'pouch','1-15':'daeboreum','4-8':'lotusLight','5-5':'dano','7-7':'bridge','8-15':'harvest'};
export const solarTable=JSON.parse(readFileSync(new URL('./art/solar-terms.json',import.meta.url),'utf8'));
// The Korean civil day 105 days after the previous winter solstice.
export function hansik(year){
  const winter=solarTable[year-1]?.[23];
  return winter===undefined?null:new Date(winter*60000+(105*24+9)*3600000).toISOString().slice(0,10);
}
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
  if(mmdd.startsWith('04-')&&hansik(+day.slice(0,4))===day)return 'hansik';
  if(Object.hasOwn(observed,day))return observed[day];
  for(const adjacent of [noon-86400000,noon+86400000]) {
    const nearby=lunar[lunarDate(adjacent)];
    if(nearby==='pouch'||nearby==='harvest')return nearby;
  }
  return null;
}
