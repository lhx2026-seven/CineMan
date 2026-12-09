'use strict';
(function(root) {
  const PRODUCTS=Object.freeze(['吉拿棒','車輪餅','可麗餅','雞蛋糕','滷雞爪','烤玉米','甜不辣','甘蔗','雞米花','熱狗','巧克力','洋芋片','小披薩','蝦餅','精釀啤酒','薯條','小杯冰淇淋','彈珠汽水']);
  function draw(seed,year=2022) {
    if(!Number.isInteger(year)||year<2022)throw Error('獨家餐飲年度錯誤');
    const random=root.CinemaRules.seededRandom(year===2022?`exclusive-food/v1/${seed}`:`exclusive-food/v2/${seed}/${year}`);
    return random()<0.5 ? PRODUCTS[Math.floor(random()*PRODUCTS.length)] : null;
  }
  function nextYear(seed,year,previous) {
    if(!Number.isInteger(year)||year<2023)throw Error('獨家餐飲年度錯誤');
    if(previous===null)return draw(seed,year);
    if(!PRODUCTS.includes(previous))throw Error('獨家餐飲品項錯誤');
    const random=root.CinemaRules.seededRandom(`exclusive-food/retention/v1/${seed}/${year}`);
    if(random()<0.5)return previous;
    if(random()>=0.5)return null;
    const alternatives=PRODUCTS.filter(product=>product!==previous);
    return alternatives[Math.floor(random()*alternatives.length)];
  }
  root.CinemaFood={PRODUCTS,draw,nextYear};
})(globalThis);
