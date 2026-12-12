{
const links=[...document.querySelectorAll('.toc a')];
if(links.length&&'IntersectionObserver' in window){
  const map=new Map(links.map(a=>[a.getAttribute('href').slice(1),a]));
  const io=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){links.forEach(a=>a.classList.remove('on'));const a=map.get(e.target.id);if(a){a.classList.add('on');a.scrollIntoView({block:'nearest'})}}})},{rootMargin:'-10% 0px -80% 0px'});
  document.querySelectorAll('.doc h2[id],.doc h3[id]').forEach(h=>io.observe(h));
}
}
