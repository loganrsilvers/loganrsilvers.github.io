let bigImg = document.querySelector("#thumbs div:first-of-type img");
let bigText = document.querySelector("#thumbs div:first-of-type p");
let thumbs = document.querySelectorAll("#thumbs div:last-of-type img");

// clicking a small image puts it in the big spot, and its alt text in the paragraph
thumbs.forEach(function(thumb){
    thumb.onclick = function(){
        bigImg.src = thumb.src;
        bigText.textContent = thumb.alt;
    };
});

thumbs[0].click();
