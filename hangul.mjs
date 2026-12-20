import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';

// Galmuri11 at its native 12-pixel advance, in Unicode order. Decode only
// the glyphs used by a card. Each exported SVG still holds just pixel paths.
const count=11172+51, stride=22;
const faces=JSON.parse(readFileSync(new URL('./art/hangul.json',import.meta.url),'utf8'))
  .map(({rows})=>inflateSync(Buffer.from(rows,'base64'),{maxOutputLength:count*stride}));
if(faces.some(data=>data.length!==count*stride))throw Error('Invalid Hangul table');

export function hangulGlyph(ch,bold=false) {
  const n=ch.codePointAt(0);
  const i=n>=0xac00&&n<=0xd7a3?n-0xac00:n>=0x3131&&n<=0x3163?11172+n-0x3131:-1;
  if(i<0)return;
  const data=faces[+bold];
  return [12,0,0,12,Array.from({length:11},(_,y)=>data.readUInt16BE(i*stride+2*y))];
}

export function cleanText(value) {
  return String(value).normalize('NFC').replace(/\s+/gu,' ').trim();
}
export const supportedText=value=>/^[ -~가-힣ㄱ-ㅣ]+$/u.test(value);
