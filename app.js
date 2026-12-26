import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";
const $ = id => document.getElementById(id);
const chess = new Chess();
const glyphs = {w:{k:"♔",q:"♕",r:"♖",b:"♗",n:"♘",p:"♙"},b:{k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"}};
let mode="computer", humanColor="w", selected=null, legal=[], flipped=false, busy=false;
let engine=null, engineReady=false, watchdog=null, lastMove=null, gameStarted=false, gameOver=false;
let depth=+(localStorage.getItem("ce-depth")||12), rating=+(localStorage.getItem("ce-rating")||800);
let baseSeconds=600, clocks={w:600,b:600}, activeClock=null, clockTimer=null, historyView=null, savedThisGame=false;
const readStore=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
let profile=readStore("ce-profile",{played:0,wins:0,draws:0,losses:0});
let savedGames=readStore("ce-games",[]);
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
  if(clocks[color]<=0){stopClock();gameOver=true;busy=false;const winner=color==="w"?"Siyah":"Beyaz";$ ("status").textContent=(color==="w"?"Beyaz":"Siyah")+" süreyi bitirdi. "+winner+" kazandı.";$("levelText").textContent="Süre bitti.";saveTimedGame(color)}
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
 const result=chess.isCheckmate()?(chess.turn()===(mode==="local"?"w":humanColor)?"loss":"win"):"draw";
 if(mode==="computer"){
  rating=Math.max(400,Math.min(2600,rating+(result==="win"?18:result==="loss"?-12:2)));
  localStorage.setItem("ce-rating",rating);$("elo").textContent=rating;
  $("levelText").textContent=result==="win"?"Kazandın · seviye puanın arttı.":result==="loss"?"Kaybettin · sonraki maç için tekrar dene.":"Beraberlik · seviye puanın güncellendi.";
 }
 $("status").textContent=result==="win"?"ŞAH MAT · Kazandın!":result==="loss"?"ŞAH MAT · Bu oyunu rakip kazandı.":"Oyun berabere bitti.";
 saveCompletedGame(result);
}
function saveTimedGame(loser){if(savedThisGame)return;savedThisGame=true;const result=mode==="local"?(loser==="w"?"loss":"win"):(loser===humanColor?"loss":"win");if(mode==="computer"){rating=Math.max(400,rating+(result==="win"?18:-12));localStorage.setItem("ce-rating",rating);$("elo").textContent=rating}profile.played++;if(result==="win")profile.wins++;else profile.losses++;localStorage.setItem("ce-profile",JSON.stringify(profile));const record={date:new Date().toLocaleString("tr-TR"),mode,opponent:mode==="local"?"Yerel 2 oyuncu":"Bilgisayar",result,moves:chess.history(),pgn:chess.pgn(),rating};savedGames.unshift(record);savedGames=savedGames.slice(0,30);localStorage.setItem("ce-games",JSON.stringify(savedGames));renderSavedGames();renderProfile();renderAnalysis(record)}
function saveCompletedGame(result){
 if(savedThisGame)return;savedThisGame=true;
 profile.played++;if(result==="win")profile.wins++;else if(result==="draw")profile.draws++;else profile.losses++;
 localStorage.setItem("ce-profile",JSON.stringify(profile));
 const record={date:new Date().toLocaleString("tr-TR"),mode,opponent:mode==="local"?"Yerel 2 oyuncu":"Bilgisayar",result,moves:chess.history(),pgn:chess.pgn(),rating};
 savedGames.unshift(record);savedGames=savedGames.slice(0,30);localStorage.setItem("ce-games",JSON.stringify(savedGames));
 renderSavedGames();renderProfile();renderAnalysis(record);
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
 clearWatchdog();stopClock();chess.reset();selected=null;legal=[];lastMove=null;busy=false;gameStarted=false;gameOver=false;savedThisGame=false;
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
// Training: each exercise is checked against legal chess moves, not free-form text.
const puzzles=[
 {fen:"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",answer:"e4",prompt:"Beyazsın. Merkezde alan kazanmak için hangi piyon hamlesi güçlü bir başlangıçtır?",why:"e4 hamlesi merkezde alan kazanır ve fil ile vezirin gelişimini açar."},
 {fen:"rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2",answer:"Nf3",prompt:"Siyah e5 oynadı. Atını geliştirirken e5 piyonuna baskı kuran hamleyi bul.",why:"Af3 hem gelişim sağlar hem de e5 piyonuna saldırır."},
 {fen:"r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 2 3",answer:"O-O",prompt:"Taşların gelişti. Şahını güvene alıp kaleyi oyuna sokan hamleyi bul.",why:"Kısa rok şahı güvene alır ve kaleyi merkeze yaklaştırır."}
];
let puzzleIndex=0;
function showPuzzle(){const p=puzzles[puzzleIndex];$("puzzlePrompt").textContent=p.prompt;$("puzzleAnswer").value="";$("puzzleFeedback").textContent=`Alıştırma ${puzzleIndex+1}/${puzzles.length} · Hamleni yazıp kontrol et.`}
$("checkPuzzle").onclick=()=>{const p=puzzles[puzzleIndex];try{const test=new Chess(p.fen);const move=test.move($("puzzleAnswer").value.trim());if(move&&move.san===p.answer){$("puzzleFeedback").textContent="Doğru! "+p.why;$("puzzleFeedback").classList.add("good")}else throw Error("wrong")}catch{$("puzzleFeedback").textContent="Henüz değil. Yasal hamle notasyonunu kontrol et ve tekrar dene.";$("puzzleFeedback").classList.remove("good")}};
$("nextPuzzle").onclick=()=>{puzzleIndex=(puzzleIndex+1)%puzzles.length;showPuzzle()};showPuzzle();
// Bite-sized lessons with independent progress.
const lessons=[
 ["Merkezi kontrol et","Merkezdeki e4, d4, e5 ve d5 kareleri taşlarının hareket alanını artırır. Piyonlarla merkezi kontrol etmek açılışta güçlü bir fikirdir."],
 ["Taşlarını geliştir","At ve fillerini erken oyuna sok. Aynı taşı gereksiz yere tekrar tekrar oynatmak yerine yeni taşları geliştir."],
 ["Şahını güvene al","Genellikle erken rok atmak şahını güvene alır ve kalelerinin bağlantı kurmasına yardımcı olur."]
];let lessonIndex=0,lessonDone=readStore("ce-lessons",[]);
function showLesson(){const l=lessons[lessonIndex];$("lessonTitle").textContent=l[0];$("lessonText").textContent=l[1];$("lessonStep").textContent=`Ders ${lessonIndex+1} / ${lessons.length}`;$("lessonProgress").textContent=`${lessonDone.length} / ${lessons.length} tamamlandı`;$("lessonNext").textContent=lessonIndex===lessons.length-1?"Dersi tamamla":"Sonraki ders"}
$("lessonPrev").onclick=()=>{lessonIndex=Math.max(0,lessonIndex-1);showLesson()};$("lessonNext").onclick=()=>{if(!lessonDone.includes(lessonIndex)){lessonDone.push(lessonIndex);localStorage.setItem("ce-lessons",JSON.stringify(lessonDone))}if(lessonIndex<lessons.length-1)lessonIndex++;else lessonIndex=0;showLesson()};showLesson();
// Opening explorer: play a legal move sequence on the main board.
const openings={italian:{desc:"1. e4 e5 2. Af3 Ac6 3. Fc4 · hızlı gelişim ve merkez mücadelesi.",moves:["e4","e5","Nf3","Nc6","Bc4"]},sicilian:{desc:"1. e4 c5 · Siyah, merkezde asimetrik karşı oyun arar.",moves:["e4","c5"]},queens:{desc:"1. d4 d5 2. c4 · Beyaz merkezde alan ve baskı hedefler.",moves:["d4","d5","c4"]}};
$("openingSelect").onchange=()=>$("openingDescription").textContent=openings[$("openingSelect").value].desc;
$("tryOpening").onclick=()=>{resetToPosition();const line=openings[$("openingSelect").value];for(const san of line.moves)chess.move(san);lastMove=null;render();$("openingFeedback").textContent="Açılış hamleleri tahtaya uygulandı. Şimdi konumu inceleyebilirsin."};
$("resetOpening").onclick=()=>{resetToPosition();$("openingFeedback").textContent="Başlangıç konumuna dönüldü."};
function resetToPosition(){clearWatchdog();stopClock();chess.reset();selected=null;legal=[];lastMove=null;busy=false;gameStarted=false;gameOver=false;savedThisGame=true;clocks={w:baseSeconds,b:baseSeconds};paintClocks()}
// Persistent match history and simple post-game report.
function renderSavedGames(){ $("savedCount").textContent=`${savedGames.length} kayıt`;const host=$("savedGameList");host.innerHTML="";if(!savedGames.length){host.textContent="Henüz kayıtlı maç yok. İlk maçını tamamladığında burada görünecek.";return}savedGames.forEach((g,i)=>{const row=document.createElement("div");row.className="saved-row";const info=document.createElement("div");const strong=document.createElement("strong");strong.textContent=`${g.result==="win"?"Galibiyet":g.result==="draw"?"Beraberlik":"Mağlubiyet"} · ${g.opponent}`;const small=document.createElement("small");small.textContent=`${g.date} · ${Math.ceil(g.moves.length/2)} hamle`;info.append(strong,small);const btn=document.createElement("button");btn.textContent="PGN";btn.onclick=()=>{const blob=new Blob([g.pgn||g.moves.join(" ")],{type:"text/plain"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`chess-evolution-mac-${i+1}.pgn`;a.click();URL.revokeObjectURL(url)};row.append(info,btn);host.append(row)})}
function renderProfile(){$("profileRating").textContent=rating;$ ("profilePlayed").textContent=profile.played;$ ("profileWins").textContent=profile.wins;$ ("profileDraws").textContent=profile.draws}
function renderAnalysis(g=savedGames[0]){if(!g){$("analysisSummary").textContent="Henüz tamamlanmış bir maç yok. Maç bittiğinde burada özetini görebilirsin.";return}const moves=g.moves||[];let captures=0,checks=0;try{const replay=new Chess();for(const san of moves){const m=replay.move(san);if(m.captured)captures++;if(replay.isCheck())checks++}}catch{}$("analysisSummary").textContent=`${g.date} tarihinde ${g.opponent} ile oynadığın maç: ${g.result==="win"?"galibiyet":g.result==="draw"?"beraberlik":"mağlubiyet"}. Hamle notasyonu kaydedildi; PGN dosyasını Geçmiş bölümünden indirebilirsin.`;$("analysisMoves").textContent=moves.length;$("analysisCaptures").textContent=captures;$("analysisChecks").textContent=checks}
$("refreshAnalysis").onclick=()=>renderAnalysis();renderSavedGames();renderProfile();renderAnalysis();
// Local appearance preferences.
const prefs=readStore("ce-prefs",{style:"classic",coords:true});$("boardStyle").value=prefs.style;$("coordsToggle").checked=prefs.coords;
$("savePreferences").onclick=()=>{const p={style:$("boardStyle").value,coords:$("coordsToggle").checked};localStorage.setItem("ce-prefs",JSON.stringify(p));document.body.dataset.boardStyle=p.style;document.body.classList.toggle("hide-coords",!p.coords);$("preferencesFeedback").textContent="Ayarların uygulandı ve kaydedildi."};document.body.dataset.boardStyle=prefs.style;document.body.classList.toggle("hide-coords",!prefs.coords);
$("clockCaption").textContent="RAPID · 10+0";paintClocks();render();startEngine();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
