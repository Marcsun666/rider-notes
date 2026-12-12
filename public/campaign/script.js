// Dialogue is stored with speaker IDs so the notebook and screen reader use the same cast.
export function lines(text) {
 return text.trim().split('\n').map(line=>{
  const split=line.indexOf('>');
  if(split<1)throw new Error('对白缺少说话人 '+line);
  return {role:line.slice(0,split).trim(),text:line.slice(split+1).trim()};
 });
}
export const reply=(say,mark,minutes,text)=>({say,mark,minutes,turns:lines(text)});
export const branch=(say,text,...replies)=>({say,turns:lines(text),replies});
export const scene=(open,at,left,right,leave)=>({open:lines(open),at:lines(at),branches:[left,right],leave:lines(leave)});
// A compact, editable form of a scene: speaker>line separated by a vertical bar.
const speech=text=>text.replaceAll('|','\n');
export function write(open,at,paths,leave) {
 const branches=paths.map(([say,exchange,responses])=>branch(say,speech(exchange),
  ...responses.map(([label,mark,minutes,answer])=>reply(label,mark,minutes,speech(answer)))));
 return scene(speech(open),speech(at),...branches,speech(leave));
}
