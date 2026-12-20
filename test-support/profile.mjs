import {playerNumber, readProfile} from '../index.mjs';

// Resolve the configured player mode just as the build does. Unit tests never
// contact GitHub and should work when a fork edits its own profile.json.
export async function offlineProfile(config=readProfile()) {
  const request=async()=>({ok:true,json:async()=>({login:config.login,id:123456789})});
  return {...config,player:await playerNumber(config,request)};
}
