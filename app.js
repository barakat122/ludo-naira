const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const screens=["homeScreen","lobbyScreen","gameScreen","walletScreen","leaderScreen","rulesScreen","profileScreen"];
function show(id){screens.forEach(s=>$("#"+s).classList.toggle("active",s===id));$$(".nav-item").forEach(b=>b.classList.toggle("selected",b.dataset.nav===id));window.scrollTo(0,0)}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),2600)}
$$("[data-back]").forEach(b=>b.onclick=()=>show(b.dataset.back));
$$("[data-nav]").forEach(b=>b.onclick=()=>show(b.dataset.nav));
$("#walletBtn").onclick=()=>show("walletScreen");$("#leaderBtn").onclick=()=>show("leaderScreen");$("#rulesBtn").onclick=()=>show("rulesScreen");$("#profileBtn").onclick=()=>show("profileScreen");
$("#freeBtn").onclick=()=>{show("lobbyScreen");loadRooms()};
$("#cashBtn").onclick=()=>{show("lobbyScreen");toast("Cash matches are disabled. Free online rooms only.")};
$("#navPlay").onclick=()=>{show("lobbyScreen");loadRooms()};

// Supabase public browser configuration. This key is designed for client use;
// database Row Level Security and authenticated RPCs protect the data.
const SUPABASE_URL="https://dtimabcymusyqamwjurf.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable_hBXQV1NL1b04Jgd31zNLNw_McSgDhct";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
let currentUser=null, roomChannel=null, activeRoomId=null;

function authMessage(message){$("#authMessage").textContent=message;}
function setAuthUI(user){
  currentUser=user;
  $("#authPanel").hidden=!!user;
  $("#signedInPanel").hidden=!user;
  if(user){
    $("#signedInEmail").textContent=user.email||"";
    $("#playerName").value=user.user_metadata?.display_name||localStorage.getItem("ludoName")||"New Player";
    ensureProfile(user).catch(e=>console.warn("Profile sync:",e.message));
  } else {
    if(roomChannel){sb.removeChannel(roomChannel);roomChannel=null;}
    activeRoomId=null;
    $("#myRoomPanel").hidden=true;
  }
}
async function ensureProfile(user){
  const name=(user.user_metadata?.display_name||localStorage.getItem("ludoName")||"New Player").slice(0,20);
  const {error}=await sb.from("profiles").upsert({id:user.id,display_name:name},{onConflict:"id"});
  if(error) console.warn("Profile save:",error.message);
}
$("#signUpBtn").onclick=async()=>{
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value,name=$("#authName").value.trim();
  if(!name||!email||password.length<6)return authMessage("Enter a display name, valid email and password of at least 6 characters.");
  $("#signUpBtn").disabled=true;
  const {data,error}=await sb.auth.signUp({email,password,options:{data:{display_name:name}}});
  $("#signUpBtn").disabled=false;
  if(error)return authMessage(error.message);
  if(data.session){setAuthUI(data.user);authMessage("Account created. You are signed in.");toast("Welcome to Ludo Naira!");}
  else authMessage("Account created. Check your email for the confirmation link, then sign in.");
};
$("#signInBtn").onclick=async()=>{
  const email=$("#authEmail").value.trim(),password=$("#authPassword").value;
  if(!email||!password)return authMessage("Enter your email and password.");
  $("#signInBtn").disabled=true;
  const {data,error}=await sb.auth.signInWithPassword({email,password});
  $("#signInBtn").disabled=false;
  if(error)return authMessage(error.message);
  setAuthUI(data.user);authMessage("You are signed in.");toast("Signed in successfully.");
};
$("#signOutBtn").onclick=async()=>{const {error}=await sb.auth.signOut();if(error)return toast(error.message);setAuthUI(null);toast("You have signed out.");show("homeScreen");};
$("#saveProfile").onclick=async()=>{
  if(!currentUser)return;
  const name=$("#playerName").value.trim();
  if(!name)return toast("Enter a display name.");
  const {error}=await sb.from("profiles").upsert({id:currentUser.id,display_name:name},{onConflict:"id"});
  if(error)return toast(error.message);
  await sb.auth.updateUser({data:{display_name:name}});
  localStorage.setItem("ludoName",name);toast("Player profile updated.");
};
sb.auth.getSession().then(({data})=>setAuthUI(data.session?.user||null));
sb.auth.onAuthStateChange((_event,session)=>setAuthUI(session?.user||null));

function requireLogin(){if(!currentUser){toast("Please create an account or sign in first.");show("profileScreen");return false;}return true;}
async function loadRooms(){
  if(!requireLogin())return;
  const list=$("#onlineRoomList");list.innerHTML='<div class="empty-state">Loading rooms…</div>';
  const {data,error}=await sb.rpc("list_open_free_rooms");
  if(error){list.innerHTML='<div class="empty-state">Could not load rooms. Please try again.</div>';return toast(error.message);}
  list.innerHTML="";
  if(!data?.length){list.innerHTML='<div class="empty-state">No waiting rooms yet. Create one and invite a friend.</div>';return;}
  data.forEach(room=>{
    const card=document.createElement("div");card.className="room";
    const info=document.createElement("div");
    const title=document.createElement("b");title.textContent=`Room ${room.room_code}`;
    const meta=document.createElement("small");meta.textContent=`${room.seats_taken}/${room.player_limit} players • Free`;
    info.append(title,meta);
    const btn=document.createElement("button");btn.textContent="Join room";
    btn.onclick=()=>joinRoom(room.room_code);
    card.append(info,btn);list.append(card);
  });
}
async function createRoom(playerLimit){
  if(!requireLogin())return;
  const {data,error}=await sb.rpc("create_free_room",{p_player_limit:playerLimit});
  if(error)return toast(error.message);
  toast(`Room ${data.room_code} created. Share the code with a friend.`);
  await openOnlineRoom(data.id);
  await loadRooms();
}
async function joinRoom(code){
  if(!requireLogin())return;
  if(!code.trim())return toast("Enter a room code.");
  const {data,error}=await sb.rpc("join_free_room",{p_room_code:code.trim().toUpperCase()});
  if(error)return toast(error.message);
  toast(`Joined room ${data.room_code}.`);
  await openOnlineRoom(data.id);
  await loadRooms();
}
$("#create2Btn").onclick=()=>createRoom(2);
$("#create4Btn").onclick=()=>createRoom(4);
$("#joinRoomBtn").onclick=()=>joinRoom($("#joinRoomCode").value);
$("#joinRoomCode").addEventListener("keydown",e=>{if(e.key==="Enter")joinRoom($("#joinRoomCode").value)});
async function openOnlineRoom(roomId){
  activeRoomId=roomId;
  const panel=$("#myRoomPanel");panel.hidden=false;panel.innerHTML="<b>Connecting to room…</b>";
  await refreshOnlineRoom();
  if(roomChannel)sb.removeChannel(roomChannel);
  roomChannel=sb.channel("ludo-room-"+roomId)
    .on("postgres_changes",{event:"*",schema:"public",table:"room_players",filter:"room_id=eq."+roomId},()=>{refreshOnlineRoom();loadRooms();})
    .on("postgres_changes",{event:"*",schema:"public",table:"game_rooms",filter:"id=eq."+roomId},()=>{refreshOnlineRoom();loadRooms();})
    .subscribe();
}
async function refreshOnlineRoom(){
  if(!activeRoomId)return;
  const {data:room,error}=await sb.from("game_rooms").select("id,room_code,player_limit,status").eq("id",activeRoomId).single();
  if(error)return;
  const {data:players}=await sb.from("room_players").select("user_id,seat,is_ready").eq("room_id",activeRoomId).order("seat");
  const ids=(players||[]).map(p=>p.user_id);
  let names={};
  if(ids.length){const {data:profiles}=await sb.from("profiles").select("id,display_name").in("id",ids);(profiles||[]).forEach(p=>names[p.id]=p.display_name);}
  const panel=$("#myRoomPanel");panel.hidden=false;panel.innerHTML="";
  const heading=document.createElement("b");heading.textContent=`Your room: ${room.room_code}`;
  const status=document.createElement("p");status.textContent=`Status: ${room.status==="active"?"Full — room is ready":"Waiting for players"} (${players?.length||0}/${room.player_limit})`;
  const members=document.createElement("p");members.textContent=(players||[]).map(p=>`Seat ${p.seat}: ${names[p.user_id]||"Player"}${p.is_ready?" ✓":""}`).join(" • ");
  const ready=document.createElement("button");ready.className="primary-btn";ready.textContent="I'm ready";
  ready.onclick=async()=>{const {error}=await sb.rpc("set_room_ready",{p_room_id:activeRoomId,p_ready:true});if(error)toast(error.message);else toast("You're marked as ready.");};
  const code=document.createElement("button");code.className="outline-btn";code.textContent="Copy room code";code.onclick=()=>{navigator.clipboard?.writeText(room.room_code).then(()=>toast("Room code copied.")).catch(()=>toast("Room code: "+room.room_code));};
  panel.append(heading,status,members,ready,code);
}
$("#walletBtn").onclick=()=>show("walletScreen");
const colors=["red","green","yellow","blue"],names=["Red","Green","Yellow","Blue"];
const track=[[0,4],[0,5],[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[5,0],[4,0],[3,0],[2,0],[1,0],[0,0],[0,1],[0,2],[0,3],[1,3],[2,3],[3,3],[4,3],[5,3],[6,3],[7,3],[8,3],[9,3],[10,3],[10,4],[10,5],[10,6],[9,6],[8,6],[7,6],[6,7],[6,8],[6,9],[6,10],[5,10],[4,10],[3,10],[2,10],[1,10],[0,10],[0,9],[0,8],[0,7]];
// Four home lanes lead from the outer track to the centre.
const lanes={red:[[1,5],[2,5],[3,5],[4,5],[5,5]],green:[[5,1],[5,2],[5,3],[5,4],[5,5]],yellow:[[9,5],[8,5],[7,5],[6,5],[5,5]],blue:[[5,9],[5,8],[5,7],[5,6],[5,5]]};
const starts={red:0,green:13,yellow:26,blue:39};
const safe=[0,8,13,21,26,34,39,47];
let game=null;
function startGame(room){game={room,turn:0,dice:null,players:colors.map((c,i)=>({color:c,tokens:[-1,-1,-1,-1],name:names[i]})),finished:false};$("#roomName").textContent=room;$("#moveTitle").textContent="Red's turn";$("#moveText").textContent="Roll a six to bring a token out, then tap it to move.";$("#diceFace").textContent="⚀";$("#rollBtn").disabled=false;show("gameScreen");renderGame();}
function position(color,progress){if(progress<0)return null;const idx=(starts[color]+progress)%52;return track[idx];}
function renderGame(){if(!game)return;const board=$("#board");board.innerHTML="";const cells={};for(let r=0;r<11;r++)for(let c=0;c<11;c++){const d=document.createElement("div");d.className="cell";d.style.gridRow=r+1;d.style.gridColumn=c+1;board.append(d);cells[`${r},${c}`]=d;}
 // Coloured home corners
 [[0,0,"red"],[0,7,"green"],[7,7,"yellow"],[7,0,"blue"]].forEach(([r,c,col])=>{for(let y=r;y<r+4;y++)for(let x=c;x<c+4;x++){const d=document.createElement("div");d.className="cell base "+col;d.style.gridRow=y+1;d.style.gridColumn=x+1;d.textContent="";board.append(d);}});
 track.forEach((p,i)=>{const d=cells[p.join(",")];if(d){d.classList.add("track");if(safe.includes(i))d.classList.add("safe");}});
 Object.entries(lanes).forEach(([col,arr])=>arr.forEach(p=>{const d=cells[p.join(",")];if(d)d.classList.add(col);}));
 const centre=cells["5,5"];centre.className="cell center";centre.textContent="★";
 game.players.forEach((pl,pi)=>pl.tokens.forEach((prog,ti)=>{let p=prog<0?null:prog<52?position(pl.color,prog):lanes[pl.color][Math.min(4,prog-52)];if(!p){const baseSpots={red:[[1,1],[1,2],[2,1],[2,2]],green:[[1,8],[1,9],[2,8],[2,9]],yellow:[[8,8],[8,9],[9,8],[9,9]],blue:[[8,1],[8,2],[9,1],[9,2]]};p=baseSpots[pl.color][ti];}
 const d=cells[p.join(",")];if(!d)return;const tok=document.createElement("button");tok.className=`token ${pl.color}`;tok.textContent=ti+1;tok.setAttribute("aria-label",`${pl.color} token ${ti+1}`);if(pi===game.turn&&game.dice!==null&&canMove(pl,prog,game.dice))tok.classList.add("movable");tok.onclick=()=>moveToken(pi,ti);d.append(tok);
 }));
 $("#turnDot").style.background=`var(--${colors[game.turn]})`;$("#turnText").textContent=`${names[game.turn]}'s turn`;$("#rollHint").textContent=game.dice===null?"Roll the dice":`You rolled ${game.dice}`;
 $("#playerStrip").innerHTML=game.players.map((p,i)=>`<div class="player-chip ${i===game.turn?"active":""}"><i style="background:var(--${p.color})"></i>${p.name}<br>${p.tokens.filter(x=>x===57).length}/4 home</div>`).join("");
}
function canMove(pl,prog,dice){return prog===-1?dice===6:prog<57&&prog+dice<=57;}
function roll(){if(!game||game.dice!==null)return;const v=1+Math.floor(Math.random()*6);game.dice=v;$("#diceFace").textContent=["","⚀","⚁","⚂","⚃","⚄","⚅"][v];const pl=game.players[game.turn],moves=pl.tokens.map((p,i)=>canMove(pl,p,v)?i:-1).filter(i=>i>=0);if(!moves.length){$("#moveTitle").textContent="No legal move";$("#moveText").textContent="No token can move. Your turn will pass.";$("#rollBtn").disabled=true;setTimeout(()=>nextTurn(v===6),850);}else{$("#moveTitle").textContent="Choose a token";$("#moveText").textContent="Tap one of the highlighted tokens on the board.";}renderGame();}
function moveToken(pi,ti){if(!game||game.dice===null||pi!==game.turn)return;const pl=game.players[pi],old=pl.tokens[ti];if(!canMove(pl,old,game.dice))return toast("Choose a highlighted token.");const v=game.dice;pl.tokens[ti]=old===-1?0:old+v;
 const landed=pl.tokens[ti];if(landed<52){const trackIndex=(starts[pl.color]+landed)%52;if(!safe.includes(trackIndex)){game.players.forEach((other,oi)=>{if(oi===pi)return;other.tokens=other.tokens.map(op=>{if(op>=0&&op<52&&(starts[other.color]+op)%52===trackIndex)return -1;return op;});});}}
 if(pl.tokens.every(p=>p===57)){game.finished=true;$("#moveTitle").textContent=`${pl.name} wins!`;$("#moveText").textContent="Practice match complete. No cash prize is paid.";$("#rollBtn").disabled=true;toast(`${pl.name} wins the demo match!`);renderGame();return;}
 nextTurn(v===6);}
function nextTurn(extra){if(!game)return;game.dice=null;$("#rollBtn").disabled=false;if(!extra)game.turn=(game.turn+1)%4;$("#diceFace").textContent="⚀";$("#moveTitle").textContent=`${names[game.turn]}'s turn`;$("#moveText").textContent="Roll the dice, then tap a highlighted token.";renderGame();}
$("#rollBtn").onclick=roll;
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
