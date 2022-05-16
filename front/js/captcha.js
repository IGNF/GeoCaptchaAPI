let piece            = null,
    captcha          = null,
    startPosition    = {x:0,y:0},    
    currentPosition  = {x:0,y:0,r:0},     
    distancePosition = {x:0,y:0,r:0},     
    isMouseDown      = false,
    needForRAF       = true, 
    canvasSize       = 400,
    tileSize         = 200,
    gridSize         = 50,
    chunks           = {"p1":["abc","def","ghi","jkl"],"p2":["mno","pqr","stu","vwx"],"p3":["ABC","DEF","GHI","JLK"],"p4":["MNO","PQR","STU","VWX"]}
    
function startDrag(e) {
  e.preventDefault();
  console.log("StartDrag")
  piece = e.target;
  isMouseDown = true;

  if (e.type == "touchstart"){
    if(e.changedTouches.length>0){
      startPosition = {x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY};
    }else if(e.touches.length>0){
      startPosition = {x:e.touches[0].clientX,y:e.touches[0].clientY};
    }else{
      startPosition = {x:0,y:0};
    }
  }else{
    startPosition = {x:e.clientX,y:e.clientY}; 
  }

  currentPosition = getPosition(); 
  
  captcha.onmouseup = stopDrag
  captcha.onmousemove = elementDrag

  captcha.ontouchend = stopDrag
  captcha.ontouchcancel = stopDrag
  captcha.ontouchmove = elementDrag

}    

function elementDrag(e) {
  e.preventDefault();
  //console.log("Dragging...")
  let newPosition = null
  if (e.type == "touchmove"){
    if(e.changedTouches.length>0){
      newPosition = {x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY};
    }else if(e.touches.length>0){
      newPosition = {x:e.touches[0].clientX,y:e.touches[0].clientY};
    }else{
      newPosition = {x:0,y:0};
    }
  }else{
    newPosition = {x:e.clientX,y:e.clientY}; 
  }


  distancePosition.x = Math.max(0,Math.min((newPosition.x - startPosition.x) + currentPosition.x,canvasSize-tileSize))
  distancePosition.y = Math.max(0,Math.min((newPosition.y - startPosition.y) + currentPosition.y,canvasSize-tileSize))
  distancePosition.r = currentPosition.r

  if (needForRAF && isMouseDown) {
    needForRAF = false;           
    requestAnimationFrame(update);
  }; 
}

function stopDrag(e) {
  e.preventDefault()
  console.log("StopDrag")
  let newPosition = null
  if (e.type == "touchend"){
    if(e.changedTouches.length>0){
      newPosition = {x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY};
    }else if(e.touches.length>0){
      newPosition = {x:e.touches[0].clientX,y:e.touches[0].clientY};
    }else{
      newPosition = {x:0,y:0};
    }
  }else{
    newPosition = {x:e.clientX,y:e.clientY}; 
  }

  distancePosition.x = Math.max(0,Math.min((newPosition.x - startPosition.x) + currentPosition.x,canvasSize-tileSize))
  distancePosition.y = Math.max(0,Math.min((newPosition.y - startPosition.y) + currentPosition.y,canvasSize-tileSize))
  distancePosition.r = currentPosition.r
  
  let dx=currentPosition.x-distancePosition.x
  let dy=currentPosition.y-distancePosition.y
  
  distancePosition.x=Math.floor((distancePosition.x+(gridSize/2))/gridSize)*gridSize
  distancePosition.y=Math.floor((distancePosition.y+(gridSize/2))/gridSize)*gridSize
  console.log(dx+"/"+dy)
  if(dx==0 && dy==0){
    distancePosition.r=(currentPosition.r+90)%360
		rot(chunks[piece.id],1)
  }
  piece.style.transform = "translate("+distancePosition.x+"px,"+distancePosition.y+"px) rotate( "+distancePosition.r+"deg )";

  isMouseDown = false; 
  piece=null
  captcha.onmouseup = null
  captcha.onmousemove = null
  captcha.ontouchend = null
  captcha.ontouchcancel = null
  captcha.ontouchmove = null
  
  //console.log(chunks)
  
}

function getPosition() {
//console.log(piece)
var transform = getComputedStyle(piece, null).getPropertyValue("transform")
transform = transform.split('(')[1];
transform = transform.split(')')[0];
transform = transform.split(',');
var translateX = (+transform[4])
var translateY = (+transform[5])
var angle = Math.round(Math.atan2(+transform[1],+transform[0]) * (180/Math.PI))
//console.log({x:translateX,y:translateY,r:angle})
return {x:translateX,y:translateY,r:angle};
}

function update() {
    needForRAF = true; 
    if(piece){
      piece.style.transform = "translate("+distancePosition.x+"px,"+distancePosition.y+"px) rotate( "+distancePosition.r+"deg )";
    }
}

function rot(arr,n){
let i=0
while (i<n){
  arr.push(arr.shift());
  i++
}
//return arr
}

function randomPos(){

  let x = Math.floor(Math.random()*(canvasSize-tileSize))
  let y = Math.floor(Math.random()*(canvasSize-tileSize))
  let r = Math.floor(Math.random()*4)*90
  return {x:x,y:y,r:r}
}

function valideCaptcha(e){
  e.preventDefault();
  
  if(e.target.id=="b1"){
  	let pieces = document.querySelectorAll(".draggable")
		let resultArray = []
    pieces.forEach(function(p) {
    	  piece=p
      	resultArray.push({piece:p.id,position:getPosition()})
		})
    resultArray.sort(function(a, b) {
			return ((a.position.y*1000)+a.position.x)-((b.position.y*1000)+b.position.x)
		})
    console.log(resultArray)
		let hash = ""
    resultArray.forEach(function (r){
			for(i=0;i<4;i++){
				hash+=chunks[r.piece][i]
      }
    })
    console.log(hash)
		if(hash=="abcdefghijklmnopqrstuvwxABCDEFGHIJLKMNOPQRSTUVWX"){
			
    	alert("BRAVO !! It seem that you are Human ")
    }else{
      alert("You are not Human!")
    }
  }else{
  	alert("You are not Human!")
	}
  
}


window.onload = function() {
  console.log("load")
  captcha = document.getElementById("captcha")
  let pieces = document.querySelectorAll(".draggable")
  let i=0
  pieces.forEach(function(p) {
    let startPoint= randomPos()
    // Attention, lors du VRAI Captcha, les Hash arriveront dasn l'ordre correpondant à l'orientation initiale de l'imagette !
    rot(chunks[p.id],(startPoint.r/90))
    p.style.transform = "translate("+startPoint.x+"px,"+startPoint.y+"px) rotate( "+startPoint.r+"deg )"
    
    p.onmousedown = startDrag
    p.ontouchstart = startDrag

    i++
  })

  let buttons = document.querySelectorAll(".mapButton")
  buttons.forEach(function(b){
    b.onclick = valideCaptcha
  })
 
}   
