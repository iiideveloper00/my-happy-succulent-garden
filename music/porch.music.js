// 芽芽島 · 盆栽散步日　24 小節。鋼琴和木琴對唱，短促的拍後和弦像小步走路。
import { note, chord, song } from 'walzerjs';
const changes = "<G6 D6 Em7 Bm7 Cmaj7 G6 Am7 D7 G6 D6 Em7 Bm7 Cmaj7 G6 Am7 D7 Cmaj7 Bm7 Am7 G6 Cmaj7 Bm7 Am7 D7>";

// A 段問句、留空給木琴、回應、最後把動機交回開頭。
const piano = note(`<
 [~ [b4 d5] g5 [~ d5]] [e5 d5@2 ~] [b4 [~ a4] g4 [~ b4]] [d5@2 ~ ~]
 [[e5 g5] ~ e5 d5] [b4 d5 [~ b4] ~] [a4 c5 e5 [~ c5]] [a4@2 ~ [a4 b4]]
 [g4 [b4 d5] g5 [~ d5]] [a5@2 [g5 f#5] ~] [e5 [~ d5] b4 [d5 e5]] [d5@2 ~ ~]
 [c5 [e5 g5] ~ e5] [b4 [~ d5] ~ b4] [[a4 c5] ~ b4 a4] [d5@2 ~ ~]
 [~ ~ ~ g4] [a4 b4 ~ ~] [~ ~ ~ c5] [d5@2 ~ ~]
 [e5 [~ g5] e5 ~] [d5 b4 a4 ~] [[a4 c5] ~ [b4 a4] g4] [a4@2 ~ ~]
>`).sound('grand').gain('0.32 0.29 0.32 0.25').gate(0.88).swing(0.13,4).pan(0.54).room(0.16);

// 遠處回音，第二次換它唱主旋律。
const steps = note(`<
 ~ [~ ~ ~ [d4 f#4]] ~ [~ ~ [b4 a4] g4] ~ [~ ~ ~ d4] ~ ~
 ~ ~ ~ [~ ~ [d5 b4] a4] ~ ~ ~ [~ ~ [d4 f#4] a4]
 [[g4 a4] c5 e5 ~] [~ ~ [d5 b4] g4] [[a4 b4] c5 e5 ~] [~ ~ b4 d5]
 ~ [~ ~ ~ g4] ~ [~ ~ [f#4 a4] d5]
>`).sound('marimba').gain(0.205).gate(0.74).swing(0.13,4).pan(0.41).room(0.18);

// 交錯拍後的輕撥和弦、圓潤低音和柔和低頻鼓點。
const trellis = chord(changes).voicing().anchor("a4").struct("~ x ~ [x ~]")
 .sound("harp").gate(0.38).gain("0.14 0.115").pan(0.39).lpf(3900).room(0.12);
const soil = chord(changes).rootNotes(2).struct("x ~ [x ~] ~")
 .sound("triangle").gain("0.118 0.092").adsr(0.018,0.28,0.22,0.13).lpf(580).gate(0.58);
const path = note("<[g3 ~ d4 ~] [d3 ~ a3 ~] [e3 ~ b3 ~] [b2 ~ f#3 ~] [c3 ~ g3 ~] [g3 ~ d4 ~] [a2 ~ e3 ~] [d3 ~ a3 ~]>")
 .sound("grand").gain(0.15).gate(0.65).during("1-16").pan(0.47).room(0.09);
export default song({title:"盆栽散步日",bpm:104,bars:24,seed:727,master:{gain:1.3,ceiling:-3}},{piano,steps,trellis,soil,path});
