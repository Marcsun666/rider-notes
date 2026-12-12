export const STORE='rider-notes.campaign.v3';
export function storySlot(storage){
 try{const s=JSON.parse(storage?.getItem(STORE));return s?.version===1&&Number.isInteger(s.day)&&s.day>=1&&s.day<=5&&Array.isArray(s.path)?{day:s.day,complete:s.phase==='ending'}:null;}catch{return null;}
}
