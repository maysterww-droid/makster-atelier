document.getElementById('qaWidth').onchange=e=>{document.querySelector('iframe').style.width=e.target.value+'px';document.getElementById('qaResult').textContent=e.target.value+' CSS px'};

if(new URLSearchParams(location.search).get("approval")==="1")document.querySelector("iframe").src="/approval80.html?view=approval&qa=1";
