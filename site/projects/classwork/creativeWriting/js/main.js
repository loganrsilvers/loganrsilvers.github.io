var promptText = "";

fetch("mayer.txt")
    .then(function (r) { return r.text(); })
    .then(function (text) {
        // prompts are separated by blank lines
        var prompts = text.split(/\r?\n\s*\r?\n/)
            .map(function (p) { return p.replace(/\s+/g, " ").trim(); })
            .filter(function (p) { return p.length > 0; });
        promptText = prompts[Math.floor(Math.random() * prompts.length)];
        document.getElementById("prompt").textContent = promptText;
    })
    .catch(function () {
        document.getElementById("prompt").textContent = "Couldn't load prompts.";
    });

document.getElementById("save").onclick = function () {
    var body = "Prompt: " + promptText + "\n\n" + document.getElementById("writing").value;
    var blob = new Blob([body], { type: "text/plain" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "writing-" + new Date().toISOString().slice(0, 10) + ".txt";
    a.click();
    URL.revokeObjectURL(a.href);
};
