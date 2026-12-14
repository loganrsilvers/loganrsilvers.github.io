var content = document.getElementById("content");
var preview = document.createElement("iframe");
preview.title = "PDF preview";
preview.hidden = true;
content.appendChild(preview);

function showPreview(link) {
    preview.src = link.href;
    preview.hidden = false;
}

document.querySelectorAll("#projects a[href$='.pdf']").forEach(function (link) {
    link.addEventListener("mouseenter", function () {
        showPreview(link);
    });
    link.addEventListener("focus", function () {
        showPreview(link);
    });
});
