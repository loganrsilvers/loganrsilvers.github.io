let slides = document.querySelectorAll("#slideshow img");
let arrows = document.querySelectorAll("#slideshow button");
let slide = 0;

function showSlide(n){
    slide = (n + slides.length) % slides.length;
    slides.forEach(function(img, i){
        img.hidden = i != slide;
    });
}

arrows[0].onclick = function(){ showSlide(slide - 1); };
arrows[1].onclick = function(){ showSlide(slide + 1); };

showSlide(0);
