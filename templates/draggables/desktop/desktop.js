let topZ = 1;

function bringToFront(win){
    topZ++;
    win.style.zIndex = topZ;
}

function openWindow(id){
    let win = document.getElementById(id);
    win.style.display = "block";
    bringToFront(win);
}

function closeWindow(id){
    document.getElementById(id).style.display = "none";
}

let dragging = null;
let offsetX = 0;
let offsetY = 0;

document.querySelectorAll(".titlebar").forEach(function(bar){
    bar.addEventListener("pointerdown", function(e){
        if (e.target.tagName === "BUTTON") return;
        dragging = bar.parentElement;
        offsetX = e.clientX - dragging.offsetLeft;
        offsetY = e.clientY - dragging.offsetTop;
        bringToFront(dragging);
    });
});

document.addEventListener("pointermove", function(e){
    if (!dragging) return;
    dragging.style.left = (e.clientX - offsetX) + "px";
    dragging.style.top = (e.clientY - offsetY) + "px";
});

document.addEventListener("pointerup", function(){
    dragging = null;
});

document.querySelectorAll(".window").forEach(function(win){
    win.addEventListener("pointerdown", function(){
        bringToFront(win);
    });
});

document.querySelectorAll(".window").forEach(function(win){
    let minX = document.getElementById("icons").offsetWidth;
    let maxX = window.innerWidth - win.offsetWidth;
    let maxY = window.innerHeight - win.offsetHeight - 40;

    win.style.display = "block";
    win.style.left = Math.max(minX, minX + Math.random() * (maxX - minX)) + "px";
    win.style.top = Math.max(0, Math.random() * maxY) + "px";
});
