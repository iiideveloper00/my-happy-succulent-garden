// 新苗落盆的小回應，只在成功安置時響起。
import { note, song } from "walzerjs";
const buds=note("g4 b4 d5 ~").sound("marimba").gain("0.23 0.215 0.18 0.1").gate(0.8).room(0.18);
const leaves=note("~ ~ [g4,d5] ~").sound("harp").gain(0.15).room(0.15);
export default song({title:"新苗落盆",bpm:368,bars:1,loop:false,tail:0.48,seed:908},{buds,leaves});
