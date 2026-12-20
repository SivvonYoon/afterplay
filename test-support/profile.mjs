import {playerNumber} from '../index.mjs';

// Keep regression fixtures independent of a fork owner's settings and network.
export async function offlineProfile(config={}) {
  const fixture={login:'example',name:'Example',focus:['Projects'],inventory:['python','git'],
    theme:'palace',motion:true,hearts:2.5,player:'01',...config};
  const request=async()=>({ok:true,json:async()=>({login:fixture.login,id:123456789})});
  return {...fixture,player:await playerNumber(fixture,request)};
}
