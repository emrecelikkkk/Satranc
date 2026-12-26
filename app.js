import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
const $ = id => document.getElementById(id);
const chess = new Chess();
const glyphs = {w:{k:"♔",q:"♕",r:"♖",b:"♗",n:"♘",p:"♙"},b:{k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"}};
let mode="computer", humanColor="w", selected=null, legal=[], flipped=false, busy=false;
let engine=null, engineReady=false, watchdog=null, lastMove=null, gameStarted=false, gameOver=false;
let depth=+(localStorage.getItem("ce-depth")||12), rating=+(localStorage.getItem("ce-rating")||800);
let baseSeconds=600, clocks={w:600,b:600}, activeClock=null, clockTimer=null, historyView=null;
$("elo").textContent=rating; $("difficulty").value=String(depth);
function fmt(s){s=Math.max(0,Math.ceil(s));return `${Math.floor(s/60)}:${String(s%60).padStart(2,"0")}`}
function paintClocks(){
 $("whiteClock").textContent=fmt(clocks.w);$("blackClock").textContent=fmt(clocks.b);
 $("whiteClock").classList.toggle("active-clock",activeClock==="w");
 $("blackClock").classList.toggle("active-clock",activeClock==="b");
}
function stopClock(){if(clockTimer){clearInterval(clockTimer);clockTimer=null}activeClock=null;paintClocks()}
function startClock(color){
 if(gameOver)return;
 if(clockTimer)clearInterval(clockTimer);
 activeClock=color;paintClocks();
 clockTimer=setInterval(()=>{
  clocks[color]--;paintClocks();
  if(clocks[color]<=0){stopClock();gameOver=true;busy=false;$("status").textContent=(color==="w"?"Beyaz":"Siyah")+" süreyi bitirdi. "+(color==="w"?"Siyah":"Beyaz")+" kazandı."; $("levelText").textContent="Süre bitti."; }
 },1000);
}
function currentPlayerLabel(color){return mode==="local"?(color==="w"?"BEYAZ":"SİYAH"):(color===humanColor?"SEN": "BİLGİSAYAR")}
function render(){
 const board=$("board");board.innerHTML="";
 const rows=flipped?[0,1,2,3,4,5,6,7]:[7,6,5,4,3,2,1,0], cols=flipped?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7];
 for(const r of rows)for(const f of cols){
  const sq=String.fromCharCode(97+f)+(r+1),p=chess.get(sq),el=document.createElement("button");
  el.type="button";el.className="sq "+((r+f)%2?"dark":"light");el.setAttribute("aria-label",sq+(p?` ${p.color==="w"?"beyaz":"siyah"} ${p.type}`:""));
  if(selected===sq)el.classList.add("selected");if(lastMove&&(lastMove.from===sq||lastMove.to===sq))el.classList.add("last");
  const m=legal.find(x=>x.to===sq);if(m)el.classList.add(m.captured?"capture":"target");
  if((!flipped&&f===0)||(flipped&&f===7)){const c=document.createElement("span");c.className="coord rank";c.textContent=String(r+1);el.append(c)}
  if((!flipped&&r===0)||(flipped&&r===7)){const c=document.createElement("span");c.className="coord file";c.textContent=String.fromCharCode(97+f);el.append(c)}
  if(p){const holder=document.createElement("span");holder.className="piece-holder";holder.textContent=glyphs[p.color][p.type];holder.classList.add(p.color==="w"?"white-piece":"black-piece");el.append(holder)}
  el.addEventListener("click",()=>tap(sq));board.append(el);
 }
 const hist=chess.history();$("movesCount").textContent=Math.ceil(hist.length/2)+" hamle";
 let list=[];for(let i=0;i<hist.length;i+=2)list.push(`${Math.floor(i/2)+1}. ${hist[i]}${hist[i+1]?"  "+hist[i+1]:""}`);
 $("history").textContent=list.join("   ")||"İlk hamleni yap.";
 $("turnLabel").textContent=chess.turn()==="w"?"BEYAZIN SIRASI":"SİYAHIN SIRASI";
 if(chess.isCheckmate())$("status").textContent="ŞAH MAT · "+(chess.turn()==="w"?"Siyah":"Beyaz")+" kazandı.";
 else if(chess.isDraw())$("status").textContent="BERABERE";
 else if(chess.isCheck())$("status").textContent="ŞAH! "+currentPlayerLabel(chess.turn())+" hamle yapmalı.";
 else if(busy)$("status").textContent="Bilgisayar düşünüyor…";
 else if(!gameStarted)$("status").textContent=mode==="local"?"Beyaz başlar.":"Hamle sende.";
 else $("status").textContent=currentPlayerLabel(chess.turn())+" hamle yapıyor.";
}
function maybeStartClock(){if(!gameStarted){gameStarted=true;startClock(chess.turn())}}
function endGame(){
 if(gameOver)return;gameOver=true;stopClock();
 const result=chess.isCheckmate()?(chess.turn()===humanColor?"loss":"win"):"draw";
 if(mode==="computer"){
  rating=Math.max(400,Math.min(2600,rating+(result==="win"?18:result==="loss"?-12:2)));
  localStorage.setItem("ce-rating",rating);$("elo").textContent=rating;
  $("levelText").textContent=result==="win"?"Kazandın · seviye puanın arttı.":result==="loss"?"Kaybettin · sonraki maç için tekrar dene.":"Beraberlik · seviye puanın güncellendi.";
 }
 $("status").textContent=result==="win"?"ŞAH MAT · Kazandın!":result==="loss"?"ŞAH MAT · Bu oyunu rakip kazandı.":"Oyun berabere bitti.";
}
function tap(sq){
 if(busy||gameOver||chess.isGameOver())return;
 if(mode==="computer"&&chess.turn()!==humanColor)return;
 const p=chess.get(sq);
 if(selected){
  const m=legal.find(x=>x.to===sq);
  if(m){
   let promotion="q";
   if(m.promotion){const choice=window.prompt("Terfi: q (vezir), r (kale), b (fil), n (at)","q");promotion=["q","r","b","n"].includes((choice||"q").toLowerCase())?(choice||"q").toLowerCase():"q"}
   const played=chess.move({from:selected,to:sq,promotion});lastMove={from:played.from,to:played.to};selected=null;legal=[];maybeStartClock();render();
   if(chess.isGameOver()){endGame();return}
   startClock(chess.turn());
   if(mode==="computer"&&chess.turn()!==humanColor)setTimeout(aiMove,180);
   return;
  }
 }
 if(p&&p.color===chess.turn()){selected=sq;legal=chess.moves({square:sq,verbose:true})}else{selected=null;legal=[]}
 render();
}
function clearWatchdog(){if(watchdog){clearTimeout(watchdog);watchdog=null}}
function evaluate(perspective){
 const vals={p:100,n:320,b:335,r:500,q:900,k:20000};let score=0;
 const b=chess.board();for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=b[r][f];if(p){let v=vals[p.type];score+=p.color===perspective?v:-v}}
 return score;
}
function minimax(ply,alpha,beta,perspective){
 if(ply===0||chess.isGameOver())return evaluate(perspective);
 const maximizing=chess.turn()===perspective,moves=chess.moves({verbose:true});
 if(maximizing){let best=-Infinity;for(const m of moves){chess.move({from:m.from,to:m.to,promotion:m.promotion||"q"});const v=minimax(ply-1,alpha,beta,perspective);chess.undo();best=Math.max(best,v);alpha=Math.max(alpha,best);if(beta<=alpha)break}return best}
 let best=Infinity;for(const m of moves){chess.move({from:m.from,to:m.to,promotion:m.promotion||"q"});const v=minimax(ply-1,alpha,beta,perspective);chess.undo();best=Math.min(best,v);beta=Math.min(beta,best);if(beta<=alpha)break}return best;
}
function fallbackMove(note){
 clearWatchdog();if(gameOver||chess.isGameOver()){busy=false;endGame();render();return}
 const ai=chess.turn(),moves=chess.moves({verbose:true});let best=null,bestScore=-Infinity;
 for(const m of moves){chess.move({from:m.from,to:m.to,promotion:m.promotion||"q"});const score=minimax(2,-Infinity,Infinity,ai)+(Math.random()*0.02);chess.undo();if(score>bestScore){bestScore=score;best=m}}
 if(best){const played=chess.move({from:best.from,to:best.to,promotion:best.promotion||"q"});lastMove={from:played.from,to:played.to}}
 busy=false;render();if(note)$("levelText").textContent=note;
 if(chess.isGameOver()){endGame();render()}else startClock(chess.turn());
}
function aiMove(){
 if(gameOver||chess.isGameOver())return;busy=true;stopClock();render();
 if(engineReady&&engine){
  clearWatchdog();watchdog=setTimeout(()=>{try{engine.terminate()}catch(e){}engine=null;engineReady=false;fallbackMove("Stockfish yanıt vermedi; dahili rakip kullanılıyor.")},10000);
  engine.postMessage("position fen "+chess.fen());engine.postMessage("go depth "+Math.max(6,Math.min(18,Math.round(depth/2))));
 }else fallbackMove("Stockfish eklenmedi; dahili rakip devrede.");
}
function startEngine(){
 try{
  engine=new Worker("./engine/stockfish-19-lite-single.js");
  engine.onmessage=e=>{const line=String(e.data);
   if(line==="uciok")engine.postMessage("isready");
   else if(line==="readyok"){engineReady=true;$("engineState").textContent="STOCKFISH HAZIR";$("opponentName").textContent="STOCKFISH";}
   else if(line.startsWith("bestmove")){
    clearWatchdog();const u=line.split(/\s+/)[1];
    if(u&&u!=="(none)"){try{const played=chess.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});lastMove={from:played.from,to:played.to}}catch(err){fallbackMove("Motor hamlesi doğrulanamadı; dahili rakip devrede.");return}}
    busy=false;render();if(chess.isGameOver()){endGame();render()}else startClock(chess.turn());
   }
  };
  engine.onerror=()=>{$("engineState").textContent="DAHİLİ MOTOR";engineReady=false;if(busy)fallbackMove("Stockfish yüklenemedi; dahili rakip devrede.")};
  engine.postMessage("uci");
 }catch(e){$("engineState").textContent="DAHİLİ MOTOR"}
}
function resetGame(){
 clearWatchdog();stopClock();chess.reset();selected=null;legal=[];lastMove=null;busy=false;gameStarted=false;gameOver=false;
 clocks={w:baseSeconds,b:baseSeconds};paintClocks();
 if(mode==="computer"){humanColor=$("color").value;$("opponentName").textContent=engineReady?"STOCKFISH":"BİLGİSAYAR";$("playerName").textContent="SEN · "+(humanColor==="w"?"BEYAZ":"SİYAH");flipped=humanColor==="b";}
 else{$("opponentName").textContent="OYUNCU 2";$("playerName").textContent="OYUNCU 1";flipped=false}
 render();$("levelText").textContent="Yeni maç hazır.";
 if(mode==="computer"&&humanColor==="b")setTimeout(aiMove,350);
}
document.querySelectorAll(".mode").forEach(btn=>btn.addEventListener("click",()=>{
 if(btn.id==="onlineMode"){$("onlineNote").hidden=false;document.querySelectorAll(".mode").forEach(x=>x.classList.remove("active"));btn.classList.add("active");return}
 mode=btn.dataset.mode;$("onlineNote").hidden=true;document.querySelectorAll(".mode").forEach(x=>x.classList.toggle("active",x===btn));
 $("difficultyWrap").hidden=mode!=="computer";$("colorWrap").hidden=mode!=="computer";resetGame();
}));
$("newGame").onclick=resetGame;
$("undo").onclick=()=>{if(busy||gameOver)return;const n=mode==="computer"?2:1;for(let i=0;i<n;i++)chess.undo();selected=null;legal=[];lastMove=null;gameStarted=chess.history().length>0;gameOver=false;clocks={w:baseSeconds,b:baseSeconds};stopClock();if(gameStarted)startClock(chess.turn());render()};
$("flip").onclick=()=>{flipped=!flipped;render()};
$("difficulty").onchange=e=>{depth=+e.target.value;localStorage.setItem("ce-depth",depth);$("levelText").textContent="Rakip zorluğu güncellendi."};
$("timeControl").onchange=e=>{baseSeconds=+e.target.value;$("clockCaption").textContent=$("timeControl").selectedOptions[0].textContent.toUpperCase();resetGame()};
$("color").onchange=resetGame;
$("clockCaption").textContent="RAPID · 10+0";paintClocks();render();startEngine();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
