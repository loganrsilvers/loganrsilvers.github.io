let topZ = 1;
let dragging = null;
let offsetX = 0;
let offsetY = 0;

document.querySelectorAll("div").forEach(function(note){
    // put each note in a random spot on page load
    note.style.left = Math.random() * (window.innerWidth - note.offsetWidth) + "px";
    note.style.top = Math.random() * (window.innerHeight - note.offsetHeight) + "px";

    // pick up a note and bring it to the front
    note.addEventListener("pointerdown", function(e){
        dragging = note;
        offsetX = e.clientX - note.offsetLeft;
        offsetY = e.clientY - note.offsetTop;
        topZ++;
        note.style.zIndex = topZ;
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
