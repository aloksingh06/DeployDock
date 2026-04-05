let is12Hour = true;

function updateClock(){

let now = new Date();

let hours = now.getHours();
let minutes = now.getMinutes();
let seconds = now.getSeconds();

let ampm = "";

if(is12Hour){

ampm = hours >= 12 ? "PM" : "AM";

hours = hours % 12;

if(hours === 0){
hours = 12;
}

}else{
ampm = "";
}

hours = hours < 10 ? "0"+hours : hours;
minutes = minutes < 10 ? "0"+minutes : minutes;
seconds = seconds < 10 ? "0"+seconds : seconds;

document.getElementById("hours").innerHTML = hours;
document.getElementById("minutes").innerHTML = minutes;
document.getElementById("seconds").innerHTML = seconds;
document.getElementById("ampm").innerHTML = ampm;

}

function set12(){

is12Hour = true;

}

function set24(){

is12Hour = false;

}

setInterval(updateClock,1000);

updateClock();