import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
const $=id=>document.getElementById(id), chess=new Chess();
const pieceGlyphs={w:{k:"♔",q:"♕",r:"♖",b:"♗",n:"♘",p:"♙"},b:{k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"}};
function pieceSvg(type,color){
 const glyph=pieceGlyphs[color][type];
 return `<span class="piece-glyph ${color==="w"?"white-piece":"black-piece"}" aria-hidden="true">${glyph}</span>`;
}
let selected=null,legal=[],flipped=false,busy=false,engine=null,engineReady=false,engineFailed=false;
let depth=+(localStorage.getItem("ce-depth")||10),rating=+(localStorage.getItem("ce-rating")||800),humanColor="w",watchdog=null,lastMove=null;
$("elo").textContent=rating;$("difficulty").value=String(depth);
function render(){
 const board=$("board");board.innerHTML="";
 const rows=flipped?[0,1,2,3,4,5,6,7]:[7,6,5,4,3,2,1,0],cols=flipped?[7,6,5,4,3,2,1,0]:[0,1,2,3,4,5,6,7];
 for(const r of rows)for(const f of cols){
  const sq=String.fromCharCode(97+f)+(r+1),p=chess.get(sq),el=document.createElement("div");
  el.className="sq "+((r+f)%2?"dark":"light");if(selected===sq)el.classList.add("selected");
  if(lastMove&&(lastMove.from===sq||lastMove.to===sq))el.classList.add("last");
  const move=legal.find(m=>m.to===sq);if(move)el.classList.add(move.captured?"capture":"target");
  if((!flipped&&f===0)||(flipped&&f===7)){const c=document.createElement("span");c.className="coord rank";c.textContent=String(r+1);el.append(c)}
  if((!flipped&&r===0)||(flipped&&r===7)){const c=document.createElement("span");c.className="coord file";c.textContent=String.fromCharCode(97+f);el.append(c)}
  if(p){const holder=document.createElement("span");holder.className="piece-holder";holder.innerHTML=pieceSvg(p.type,p.color);el.append(holder)}
  el.addEventListener("click",()=>tap(sq));board.append(el);
 }
 $("movesCount").textContent=Math.ceil(chess.history().length/2)+" hamle";
 const hist=chess.history();let rowsText=[];for(let i=0;i<hist.length;i+=2)rowsText.push(`${Math.floor(i/2)+1}. ${hist[i]}${hist[i+1]?"  "+hist[i+1]:""}`);
 $("history").textContent=rowsText.join("   ")||"İlk hamleni yap.";
 $("status").textContent=chess.isCheckmate()?"ŞAH MAT":chess.isDraw()?"BERABERE":chess.isCheck()?"ŞAH!":busy?"Rakip düşünüyor…":chess.turn()==="w"?"Hamle sende.":"Rakibin sırası.";
}
function tap(sq){
 if(busy||chess.isGameOver()||chess.turn()!==humanColor)return;
 const p=chess.get(sq);
 if(selected){const m=legal.find(x=>x.to===sq);if(m){try{const played=chess.move({from:selected,to:sq,promotion:"q"});lastMove={from:played.from,to:played.to};selected=null;legal=[];render();if(chess.isGameOver())finish();else setTimeout(aiMove,160);return}catch(e){}}}
 if(p&&p.color===humanColor){selected=sq;legal=chess.moves({square:sq,verbose:true})}else{selected=null;legal=[]}render();
}
function clearWatchdog(){if(watchdog){clearTimeout(watchdog);watchdog=null}}
function aiMove(){
 if(chess.isGameOver())return;busy=true;render();
 if(engineReady&&engine){clearWatchdog();watchdog=setTimeout(()=>{engineFailed=true;try{engine.terminate()}catch(e){}engine=null;engineReady=false;fallbackMove("Stockfish yanıt vermedi; temel rakip devrede.");},8000);engine.postMessage("position fen "+chess.fen());engine.postMessage("go depth "+depth)}
 else fallbackMove("Stockfish dosyası eksik; temel rakip devrede.");
}
function evaluateBlack(){
 const vals={p:100,n:320,b:335,r:500,q:900,k:20000};let score=0;
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){const p=chess.board()[r][f];if(p){let v=vals[p.type];score+=(p.color==="b"?v:-v)}}
 if(chess.isCheckmate())score+=chess.turn()==="w"?100000:-100000;
 return score;
}
function minimax(ply,alpha,beta){
 if(ply===0||chess.isGameOver())return evaluateBlack();
 const maximizing=chess.turn()==="b",moves=chess.moves({verbose:true});
 if(maximizing){let best=-Infinity;for(const m of moves){chess.move(m);const v=minimax(ply-1,alpha,beta);chess.undo();best=Math.max(best,v);alpha=Math.max(alpha,best);if(beta<=alpha)break}return best}
 let best=Infinity;for(const m of moves){chess.move(m);const v=minimax(ply-1,alpha,beta);chess.undo();best=Math.min(best,v);beta=Math.min(beta,best);if(beta<=alpha)break}return best;
}
function fallbackMove(note){
 clearWatchdog();if(chess.isGameOver()){busy=false;render();finish();return}
 const moves=chess.moves({verbose:true});let best=null,bestScore=-Infinity;
 for(const m of moves){chess.move({from:m.from,to:m.to,promotion:m.promotion||"q"});const score=minimax(2,-Infinity,Infinity)+Math.random()*0.01;chess.undo();if(score>bestScore){bestScore=score;best=m}}
 if(best){const played=chess.move({from:best.from,to:best.to,promotion:best.promotion||"q"});lastMove={from:played.from,to:played.to}}
 busy=false;render();if(note)$("levelText").textContent=note;if(chess.isGameOver())finish();
}
function startEngine(){
 try{engine=new Worker("./engine/stockfish-19-lite-single.js");engine.onmessage=e=>{const line=String(e.data);
  if(line==="uciok")engine.postMessage("isready");
  else if(line==="readyok"){engineReady=true;engineFailed=false;$("engineState").textContent="STOCKFISH HAZIR";$("opponentName").textContent="STOCKFISH";$("status").textContent="Motor hazır. Hamle sende."}
  else if(line.startsWith("bestmove")){clearWatchdog();const u=line.split(/\s+/)[1];if(u&&u!=="(none)"){try{const played=chess.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]||"q"});lastMove={from:played.from,to:played.to}}catch(err){fallbackMove("Motor hamlesi geçersiz; temel rakip devrede.");return}}busy=false;render();if(chess.isGameOver())finish()}
 };
 engine.onerror=()=>{engineFailed=true;engineReady=false;$("engineState").textContent="TEMEL RAKİP";$("opponentName").textContent="TEMEL RAKİP";if(busy)fallbackMove("Stockfish yüklenemedi; temel rakip devrede.")};
 engine.postMessage("uci");
 }catch(e){engineFailed=true;$("engineState").textContent="TEMEL RAKİP";$("opponentName").textContent="TEMEL RAKİP"}
}
function finish(){
 const result=chess.isCheckmate()&&chess.turn()===humanColor?"loss":chess.isCheckmate()?"win":"draw";
 rating=Math.max(400,Math.min(2600,rating+(result==="win"?24:result==="loss"?-18:2)));localStorage.setItem("ce-rating",rating);$("elo").textContent=rating;
 $("levelText").textContent=result==="win"?"Kazandın: sonraki oyun biraz zorlaşır.":result==="loss"?"Kaybettin: sonraki oyun biraz kolaylaşır.":"Beraberlik: seviye güncellendi.";
 depth=Math.max(6,Math.min(18,Math.round(depth+(result==="win"?1:result==="loss"?-1:0))));localStorage.setItem("ce-depth",depth);
}
$("newGame").onclick=()=>{clearWatchdog();chess.reset();selected=null;legal=[];lastMove=null;busy=false;render()};
$("undo").onclick=()=>{if(busy)return;chess.undo();chess.undo();selected=null;legal=[];lastMove=null;render()};
$("flip").onclick=()=>{flipped=!flipped;render()};
$("difficulty").onchange=e=>{depth=+e.target.value;localStorage.setItem("ce-depth",depth);$("levelText").textContent="Zorluk ayarlandı."};
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
render();startEngine();
