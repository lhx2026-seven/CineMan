'use strict';
(function(root) {
  const OLD_FILMS = [{id:'MV0001',title:'魔猴'},{id:'MV0002',title:'恐怖速食店'},{id:'MV0003',title:'酆都'}];
  const POSTER_VERSIONS = {"MV0128":"cc5bf4c6f7a8","MV0127":"c7fd6abb4dd8","MV0126":"caa8f6e99dbb","MV0125":"fee2ca17c4df","MV0124":"0c24b7b0c6f4","MV0123":"7ceb7cd96283","MV0122":"d9eb398c5195","MV0121":"a860ad96451b","MV0120":"f41ecfea826b","MV0119":"90b53d1dae3a","MV0118":"31fc9894c365","MV0297":"00e4ca679f17","MV0296":"7dfe1094b2ef","MV0295":"00f1c4decc9e","MV0294":"68675368aba1","MV0293":"1dbed0f1abec","MV0308":"a71154c6613b","MV0307":"76c7be986d50","MV0306":"c40a689d8f08","MV0001":"a8e921a7c903","MV0002":"8a0849bc2888","MV0003":"59e69941d84b","MV0041":"153b0ad58900","MV0042":"7f74b83c55ef","MV0043":"38f12b4487e6","MV0044":"ba99b7aef238","MV0045":"4b97ba25203f","MV0046":"54ad6d13d8d9","MV0047":"85d4eb9e6e56","MV0048":"fe91cace7a87","MV0049":"d441592e34f6","MV0050":"d55689439c02","MV0053":"614f38aecd47","MV0033":"ef506827e128","MV0034":"179c2e56167d","MV0035":"b96100efa45e","MV0036":"58e3ab48c75d","MV0051":"fb67b8111081","MV0052":"8e4f2155f244","MV0109":"c15c57e081b7","MV0110":"a7caf130f67a","MV0111":"2a8e57baf79a","MV0112":"2908fb1f5101","MV0113":"d17d2894da48","MV0114":"587ef5457eb0","MV0115":"430d80880762","MV0116":"cd90add03791","MV0117":"9eae1723b0d0","MV0298":"b0fd875a1211","MV0299":"c48c4aafa080","MV0300":"d20becb61392","MV0301":"0ac41c4a92d4","MV0302":"52866996ba94","MV0303":"cdeba2c4bd05","MV0304":"ea8c99491b0d","MV0305":"0f9bbaec9771","MV0012":"1a51757c428e","MV0013":"099b7066acef","MV0014":"644ce81757a5","MV0015":"09b6e3bf7a47","MV0016":"8011b02e1529","MV0007":"d1ac76373da8","MV0008":"3a8309f0741a","MV0009":"f81dccca20a0","MV0010":"9ce36718b5cd","MV0011":"447ed6b43a24","MV0075":"9cb2651530d0","MV0076":"81e78e351227","MV0077":"c115302e195f","MV0017":"7f669f4402bd","MV0018":"7cf5422a2bb4","MV0019":"898100580fa2","MV0020":"dc3f865f0ec2","MV0021":"67ea283ccee9","MV0022":"6bbdc74fe0d1","MV0078":"b1bb39728433","MV0083":"f820a14fb473","MV0084":"69c9a85d8185","MV0079":"3655ad5e59e5","MV0080":"17ec95f8f4c6","MV0081":"110dbcae4d64","MV0082":"a008347a5cff","MV0085":"c4c9394f1b85","MV0086":"28f05ec89749","MV0087":"35be1925f7a0","MV0023":"3adc4565c8fd","MV0024":"528c8f6113ee","MV0029":"a2cef7a3e46f","MV0030":"3d8526b51e55","MV0037":"ab4f8f5491e2","MV0038":"66dc08448e98","MV0027":"0511585c09f0","MV0028":"31c7f952902e","MV0106":"f3be41784d9a","MV0107":"c5201b2c1539","MV0108":"cb298e5cd97d","MV0097":"176912559e3f","MV0098":"2f6e3638a2ac","MV0099":"6ddf111c1d6a","MV0100":"70cc310896e6","MV0101":"bb0d8732f5d9","MV0102":"e7f55c1809b4","MV0103":"68e16b7bace5","MV0104":"4a6f74c0d15f","MV0105":"9653cadb7c95","MV0088":"6b5e23ac1048","MV0089":"2f627c7ca265","MV0090":"02644716a62c","MV0091":"ba1bcefa38e8","MV0092":"5f1e9d12eada","MV0093":"be70c4f61e07","MV0094":"5c21971d67f9","MV0178":"a91f5168f827","MV0179":"31157354c3c5","MV0180":"3fc2f320d01d","MV0181":"59a4a44797a9","MV0182":"1df7faaaa884","MV0183":"bd8c593bb3e4","MV0184":"d4c2fb6b3328","MV0185":"80da5a90f89c","MV0186":"a51b470a02b6","MV0187":"e438185bd07e","MV0188":"45bb504195b2","MV0189":"9a8008f0aecf","MV0190":"2edd507faffa","MV0191":"5761133e19e4","MV0025":"a4bf59685a79","MV0026":"57a4622f1b1d","MV0031":"2bc12a51c87e","MV0032":"2519e2d7cdc7","MV0039":"12addcffffa4","MV0040":"bb3906f0a3e2","MV0250":"e8434f6fddaf","MV0251":"79bb411ccf19","MV0252":"429953c9f43e","MV0253":"7511a76e0b8f","MV0254":"a9d73285bc93","MV0255":"3d532b4d0585","MV0256":"2afd3db6b56a","MV0257":"0611ce6e60d6","MV0258":"d7f311990eac","MV0054":"355ce5206d3c","MV0055":"d9a1250df09e","MV0056":"3e1153333fe9","MV0057":"e58cb043f08b","MV0058":"e18f423feb82","MV0059":"1550c15720f9","MV0060":"392631fc577e","MV0061":"83506b1f63e4","MV0062":"1c26e3480bbd","MV0063":"8b56c381669e","MV0064":"792e5bad9f7b","MV0065":"e7a9a6169889","MV0066":"8845a67a1021","MV0067":"b14a2cb398ca","MV0068":"e40a2f5e68a6","MV0069":"19f9baa12c91","MV0070":"0ed2c5fadc38","MV0071":"72426d376323","MV0072":"4a6efbee8a2d","MV0073":"29067eeb47d4","MV0074":"5cca49e42e9c","MV0477":"025ff468cfdf","MV0482":"979be74b795b","MV0483":"9f7db67b4608","MV0484":"cbe8dd415cf9","MV0485":"398a1f702c7d","MV0487":"6db5836f3c22","MV0489":"e76bd92be763","MV0476":"ad965a76e904","MV0490":"40d3400b6b88","MV0481":"e724a9b436d1","MV0480":"3c46b30663ab","MV0486":"033d351c7122","MV0488":"7ee4658dc59a","MV0479":"788cb1ca4f11","MV0478":"e3e51751db99","MV0131":"64b5374ea3b7","MV0132":"453c48e3ca76","MV0133":"41ae15aec7c0","MV0134":"370767ddc8a5","MV0135":"157bf2efad93","MV0136":"2fa9a9109447","MV0137":"e92d17d689a1","MV0138":"fa1b536c317a","MV0139":"d7c3948e6eaf","MV0140":"e3dadbf6d9d4","MV0141":"30922a463476","MV0142":"b97651ade456","MV0143":"99898fdf05dc","MV0144":"f28c9da696a9","MV0145":"2adfcddca244","MV0146":"c4a3686a2dd1","MV0147":"7890120f34db","MV0148":"abea4ab1e7b6","MV0194":"d96e667ac2ff","MV0195":"a8a0e5def305","MV0196":"2a5abb071679","MV0197":"63eec296d0a1","MV0198":"72433eed96ab","MV0199":"f283823c9ef9","MV0200":"88333f0200a2","MV0201":"78f14304ce7a","MV0095":"6d7d4d1bcbac","MV0096":"de96af8c0d0e","MV0491":"6189f8d474fb","MV0492":"0e036d325aed","MV0493":"a36aaf78f589","MV0494":"6dd1493c0cbd","MV0495":"56e42b1ea0d2","MV0496":"825473f24ede","MV0497":"ee3e3420e5c6","MV0498":"8e42fa91bb6a","MV0499":"f4be7c8ceea6","MV0500":"0b3a0ed16af7","MV0149":"135c199f748e","MV0150":"4f8022b913d6","MV0151":"9c621e1fc155","MV0152":"c6b313f1c782","MV0153":"dce64b6402ee","MV0154":"17448b8f538c","MV0155":"41267f98c5ed","MV0156":"4eb719536763","MV0157":"80fc55201b03","MV0158":"468493019e2f","MV0159":"309fd82fcc24","MV0160":"4d3cbd589198","MV0161":"8d699c7922e6","MV0162":"77b49d21cb8f","MV0163":"d1667cd79c0c","MV0164":"11867cfb18c0","MV0165":"6c985e949683","MV0166":"2222bc2712b8","MV0167":"779ff90734a7","MV0168":"7010934e584e","MV0169":"73b78924144c","MV0170":"4ca245fe2359","MV0171":"f8b20eabfcb8","MV0172":"9299b197b773","MV0173":"c9764782b9a3","MV0174":"c4ca2d76d2cd","MV0175":"ffabbb92c6bf","MV0176":"9eed3fede18d","MV0177":"78d1e42d4667","MV0192":"65ad2b3270f4","MV0193":"5f458a81e1fa","MV0202":"346eab40e4b7","MV0203":"d4e27d73e695","MV0204":"983344e743f2","MV0205":"b7ae67ea2121","MV0206":"a423cfae8938","MV0207":"3e29c30f6a1a","MV0208":"54344873be5a","MV0209":"a5ffe791da61","MV0210":"09318927d829","MV0211":"b74604593dad","MV0212":"986ad8845a51","MV0213":"f9cf693081fd","MV0214":"da97c6c4a320","MV0215":"202bd71fb033","MV0216":"acbb7878f6a5","MV0217":"8b9149d7fd6f","MV0218":"8a78e31af31c","MV0219":"96e8aaae97d8","MV0220":"84a188b33a56","MV0221":"25d31b8eab92","MV0222":"03675ca29375","MV0223":"7e204b62110e","MV0224":"f22eaf2b5334","MV0225":"033bea02a6b1","MV0226":"ddd7f8fe8b3a","MV0227":"f74f0f380daa","MV0228":"0c1be358a797","MV0229":"70113c436b36","MV0230":"5342c1454c60","MV0231":"fca9a2becc95","MV0309":"72d93735e645","MV0310":"caad9035a4ea","MV0311":"55418173f39b","MV0312":"b17df05680ac","MV0313":"90a469a96da7","MV0470":"4af4e1ee779c","MV0471":"9e3a1272a99c","MV0472":"2b349e745e77","MV0473":"902d72ebd020","MV0474":"1f3b975365aa","MV0232":"4f4925c10898","MV0233":"b75631b4c36c","MV0234":"7e2a113433a6","MV0235":"d2f6d220b316","MV0236":"47dfb052ee70","MV0237":"6f3919ed2ec2","MV0238":"854a41ade742","MV0239":"7ce02f9b7ece","MV0240":"fa38bc4758ca","MV0241":"71c050cb7240","MV0242":"e0023ecf3510","MV0243":"d6c16419f911","MV0244":"cb8dd82d2006","MV0245":"44684c8904f6","MV0246":"b000db7abe8d","MV0247":"8b033f2e6d33","MV0248":"f6dba73b63d7","MV0249":"f9b8b2aa9004","MV0259":"582d6714235b","MV0260":"de27cc6d3702","MV0261":"1323b1196956","MV0262":"1e0400a7bcad","MV0263":"8009cb63c67b","MV0264":"6e70ea7a12a2","MV0265":"637285b854f6","MV0266":"49a66553a60d","MV0267":"f8bf40b20f89","MV0268":"e6e8a7c7b562","MV0269":"90134f873b02","MV0270":"15ff83f4ea39","MV0271":"1a04ee1a1dc2","MV0272":"718f486840de","MV0273":"2d3fb84860eb","MV0274":"3c6aeecb5c23","MV0275":"f640ef41ebf5","MV0276":"b23dcffbec50","MV0277":"95d7516f9df9","MV0278":"b39b5da6a31b","MV0279":"6798da3c0a48","MV0280":"cfa15d5b5d8a","MV0281":"07fe4beb7eef","MV0282":"014ea0fdae02","MV0283":"9736400d4b08","MV0284":"55104d1bb636","MV0285":"2ed05a52e306","MV0286":"beb2afb69509","MV0287":"957cfe28bde7","MV0288":"1f9bf30ddd13","MV0315":"2bcd48fe54ca","MV0316":"88e14d87e60a","MV0317":"d9e4df365357","MV0318":"42234533187d","MV0319":"6a45cd36c3c0","MV0320":"18e29f372d36","MV0321":"5f2b041a0369","MV0322":"765a011893d4","MV0323":"e4a30961a676","MV0324":"08dfcdbceab6","MV0325":"64859b756d8e","MV0326":"7d73c7f1378b","MV0327":"d74e7768a89b","MV0328":"dbb1a18174dd","MV0329":"0e4f2f26f8b8","MV0330":"12320e501c93","MV0331":"74d9eb52d5ad","MV0332":"cf9e153e3046","MV0333":"dfa3dfe8cd39","MV0334":"1afafaedbf87","MV0335":"21289b91a913","MV0354":"546ee5038527","MV0355":"8a613b785805","MV0356":"66b27590457f","MV0357":"35ac7608dd8e","MV0358":"0056b4f41bbf","MV0359":"c04a9767c99e","MV0336":"702a1c5712dd","MV0337":"49965c68210a","MV0338":"c330aabc8ad1","MV0339":"1aeb6b162b77","MV0340":"1d81d16851d6","MV0341":"370dbd648b98","MV0342":"a84f0286be81","MV0343":"2dea49ede534","MV0344":"b029c2c423a0","MV0345":"0f657f3045a5","MV0346":"ddd7ceeb3506","MV0347":"2ce4fcb17365","MV0348":"d65acd719918","MV0349":"54e7f3bc13e5","MV0350":"7d7c501dfa55","MV0351":"a188c2bdbb71","MV0352":"249db281cabd","MV0365":"74850928cd4b","MV0366":"3aafe9a8b5a8","MV0367":"7e00294a2ddb","MV0368":"c21323e6d37b","MV0369":"9d437e821510","MV0370":"4f69905def76","MV0371":"0df8a8c95d7d","MV0372":"c25003e488d2","MV0373":"bb65dcdea13b","MV0374":"1a6ea2c3ee18","MV0375":"37b2fcb66271","MV0376":"8f03fd26a92f","MV0377":"1e79fb9f3f01","MV0378":"30a47c6cfe7e","MV0379":"0827bb1adc37","MV0380":"eb55857c4d10","MV0381":"5d6ba89fbd77","MV0382":"20674a6e4044","MV0004":"3fe224a2e1a0","MV0005":"8f4c090101f4","MV0006":"ee7598db7a83","MV0383":"d51443543ee0","MV0384":"b9632181f7a7","MV0385":"feb07bf2d0c5","MV0386":"203f48e1d8da","MV0387":"0b3b8992a23f","MV0388":"10688e4faec1","MV0389":"61e7f8908c1c","MV0390":"8dc4acba1d2e","MV0391":"c83c689112c5","MV0392":"f9c16d2e8f45","MV0393":"8fee46372f6c","MV0394":"9794cbdadbdf","MV0395":"680085ef4dae","MV0396":"3fd036ac3c01","MV0397":"30de2b18c0d1","MV0398":"ae14c27f6bc4","MV0399":"bffb990c5b1c","MV0400":"ed18a3915255","MV0401":"b13e5a29bc80","MV0402":"6d3431f5247a","MV0403":"7f94b1a20650","MV0404":"5d52cecfff48","MV0405":"24e329187036","MV0406":"1862e280e4d0","MV0407":"7561a15267ff","MV0408":"e419f374be65","MV0409":"3e470ce30d3d","MV0410":"f95fbc348854","MV0411":"e4e70a6c7001","MV0412":"50e023d867ed","MV0413":"69bd3f1a6081","MV0414":"f9153088f0cf","MV0415":"316b4402703a","MV0416":"59f1a2476c22","MV0417":"5dbaecf7dd5e","MV0418":"0ebf5af1964d","MV0419":"9b2ae4ff4e3f","MV0421":"d679199edfd4","MV0422":"87bfba98f450","MV0423":"a52b029f5e23","MV0424":"e5ebda611e7e","MV0425":"9f9ef05085b6","MV0426":"bbf4344ce081","MV0427":"387d2ab243b4","MV0428":"321b7332f294","MV0429":"8e7caaea7702","MV0430":"7dca7e8585ba","MV0431":"be5947f85e42","MV0432":"b94eb432b101","MV0433":"593ff2fa1139","MV0434":"2529abb73d49","MV0435":"6462c0c62c3b","MV0436":"70be34244f19","MV0437":"03add2b96d3d","MV0438":"767c398da77a","MV0439":"96c321991288","MV0441":"decfad747554","MV0443":"7fb00ea190d9","MV0444":"7b25cfed9d85","MV0445":"ca10998a781c","MV0446":"1dcb4cf226c3","MV0447":"128f0836f8e4","MV0448":"d7de07334af4","MV0451":"f04d1e7e3e5d","MV0452":"ca41d80a7207","MV0453":"38b857888d56","MV0454":"9fd87e5d6a78","MV0455":"9186da4e6ae7","MV0456":"485a85599c50","MV0450":"a9019e330e05","MV0440":"e764f1443afb","MV0457":"e39c28e7c982","MV0449":"76b5e9563149","MV0459":"2bd630e40f92","MV0442":"1f6952d721ac","MV0458":"816522e59e5a","MV0460":"0b3e1bcaa4ad","MV0461":"b43e1f8fffcd","MV0462":"8df959bfd938","MV0463":"3bf0e511cf1c","MV0464":"7145a81e1542","MV0465":"ba3c0b85700c","MV0466":"493dc86b7284","MV0467":"7f71bb394f97","MV0468":"8dda0b02c178","MV0289":"f7ddddeb5feb","MV0290":"d3a156476728","MV0291":"75ef25ab0197","MV0292":"70a88cbce1d7","MV0360":"dfa58bb60d7a","MV0361":"2605450068dc","MV0362":"f5a7888bb265","MV0363":"f659a3f8a7ae","MV0364":"fe314c165b40","MV0469":"34d4387a16fa","MV0475":"d257082a1366","MV0314":"0ffa7708321c","MV0420":"cd1cf4787e3e","MV0129":"0052da068738","MV0130":"38b6f3f8893d","MV0353":"a436eef00a59","MV0503":"9ed94cc42b48","MV0501":"effc5649411d","MV0502":"bae3bedc72d3"};
  function screeningCapacity(screenCount,cinemaID='C01') {
    return root.CinemaMovieRules.screeningCapacity(screenCount,cinemaID);
  }
  function sharePercentage(slots,screenCount,cinemaID='C01') {
    const capacity=screeningCapacity(screenCount,cinemaID);
    if(!Number.isInteger(slots)||slots<0||slots>capacity)throw Error('Invalid screening slots');
    return slots*100/capacity;
  }
  function posterURL(id,runId){
    const choices=root.CinemaPosterVariants?.[id];
    if(choices?.length){
      const draw=root.CinemaRules.seededRandom('poster/v1/'+runId+'/'+id)();
      return choices[Math.floor(draw*choices.length)];
    }
    return POSTER_VERSIONS[id]?'assets/films/'+id+'.webp?v='+POSTER_VERSIONS[id]:null;
  }
  function init(form,{showBoxOffice=true,runId=''}={}) {
    const carousel = document.querySelector('#film-carousel');
    const cards = [...carousel.querySelectorAll('.film-option')];
    const posterIcon=cards[0].querySelector('.film-poster svg').cloneNode(true);
    function renderPoster(container,movie){
      const url=posterURL(movie.id,runId);
      if(url){
        const img=document.createElement('img');img.src=url;
        img.width=600;img.height=900;img.alt=`《${movie.title}》電影海報`;img.loading='lazy';img.decoding='async';container.replaceChildren(img);
      }else{const icon=posterIcon.cloneNode(true);icon.setAttribute('aria-hidden','true');container.replaceChildren(icon);}
    }
    const titleMeasure=document.createElement('canvas').getContext('2d');
    const titleObserver=new ResizeObserver(entries=>entries.forEach(({target})=>fitTitle(target)));
    function fitTitle(title){
      const width=title.clientWidth;if(!width||!title.firstElementChild)return;
      const style=getComputedStyle(title);titleMeasure.font=style.font;
      const text=title.textContent,spacing=parseFloat(style.letterSpacing)||0;
      const measured=titleMeasure.measureText(text).width+Math.max(0,Array.from(text).length-1)*spacing;
      const size=parseFloat(style.fontSize)*Math.min(1,(width-1)/Math.max(1,measured));
      title.firstElementChild.style.fontSize=`${Math.max(1,size)}px`;
    }
    function setTitle(title,text){
      const span=document.createElement('span');span.textContent=text;
      title.replaceChildren(span);title.title=text;titleObserver.observe(title);fitTitle(title);
    }
    document.fonts.ready.then(()=>form.querySelectorAll('.film-info h4,.old-film h4').forEach(fitTitle));
    const previous = document.querySelector('#previous-film'), next = document.querySelector('#next-film');
    let available=cards.length, midpoint = (available - 1) / 2;
    let center = midpoint, pointer = null, swiped = false;
    const carryRadio=form.querySelector('#carry-film'),carryButton=document.querySelector('#carry-feature-button');
    carryButton.addEventListener('click',()=>{if(carryRadio.disabled)return;carryRadio.checked=true;carryRadio.dispatchEvent(new Event('change',{bubbles:true}));});
    const specialRows=[...form.querySelectorAll('.special-screening')];
    const add=document.querySelector('#add-special-screening');
    add.addEventListener('click',()=>{
      if(add.closest('fieldset').disabled)return;
      const count=Number(form.elements.specialCount.value);
      if(count>=5 || !specialRows[count-1].querySelector('select').value)return;
      form.elements.specialCount.value=String(count+1);update();
      specialRows[count].querySelector('select').focus();
      form.elements.specialCount.dispatchEvent(new Event('change',{bubbles:true}));
    });
    function update() {
      carousel.classList.toggle('is-overview', center === midpoint);
      carryButton.setAttribute('aria-pressed',String(carryRadio.checked));
      carryButton.classList.toggle('is-selected',carryRadio.checked);
      cards.forEach((card,index)=>{
        const distance = index-center;
        card.style.setProperty('--film-distance',distance);
        card.style.setProperty('--film-depth',Math.abs(distance));
        card.style.zIndex = index === center ? '2' : '1';
        const button = card.querySelector('.film-select');
        button.tabIndex = center === midpoint || index === center ? 0 : -1;
        const selected = card.querySelector('input').checked;
        const shutdown=form.dataset.shutdown==='true';
        button.setAttribute('aria-pressed',String(selected));button.textContent = shutdown ? '暫停營業' : selected ? '已選擇' : '選為主打片';
        button.setAttribute('aria-label',shutdown ? '暫停營業' : `${selected ? '已選擇' : '選擇'}${card.querySelector('h4').textContent}`);
      });
      previous.disabled = center === 0;next.disabled = !available || center === available-1;
      document.querySelector('#film-position').textContent = available<=1 || center === midpoint ? `${available} 部新片` : `${center+1} / ${available}`;
      if(add.closest('fieldset').disabled) {
        form.elements.specialCount.value='0';
        specialRows.forEach(row=>{
          row.querySelector('select').value='';
          const price=row.querySelector('input');price.value=price.type==='range'?price.min:'';price.disabled=true;
        });
        add.hidden=true;
        return;
      }
      let count=Math.max(1,Math.min(5,Number(form.elements.specialCount.value)||1));
      specialRows.forEach((row,index)=>{if(row.querySelector('select').value)count=Math.max(count,index+1);});
      form.elements.specialCount.value=String(count);
      specialRows.forEach((row,index)=>{
        row.hidden=index>=count;
        const selected=!!row.querySelector('select').value;
        row.querySelector('.special-film-price').hidden=!selected;
        row.querySelector('input').disabled=!selected;
      });
      add.hidden=count>=5 || !specialRows[count-1].querySelector('select').value;
    }
    function browse(index) { center = Math.max(0,Math.min(Math.max(0,available-1),index));update(); }
    previous.addEventListener('click',()=>browse(center-1));next.addEventListener('click',()=>browse(center+1));
    cards.forEach((card,index)=>{
      card.addEventListener('click',()=>{if(!swiped)browse(index);});
      card.querySelector('.film-select').addEventListener('click',event=>{
        event.stopPropagation();if(swiped||event.currentTarget.disabled)return;
        browse(index);
        const input = card.querySelector('input');input.checked=true;input.dispatchEvent(new Event('change',{bubbles:true}));
      });
    });
    carousel.addEventListener('keydown',event=>{
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const focused = document.activeElement.classList.contains('film-select');
      browse(event.key==='Home'?0:event.key==='End'?cards.length-1:center+(event.key==='ArrowRight'?1:-1));
      if(focused)cards[center].querySelector('.film-select').focus({preventScroll:true});
    });
    carousel.addEventListener('pointerdown',event=>{if(event.isPrimary&&event.button===0)pointer={x:event.clientX,y:event.clientY};});
    carousel.addEventListener('pointercancel',()=>{pointer=null;});
    carousel.addEventListener('pointerup',event=>{
      if(!pointer)return;const dx=event.clientX-pointer.x,dy=event.clientY-pointer.y;pointer=null;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){swiped=true;browse(center+(dx<0?1:-1));setTimeout(()=>{swiped=false;},0);}
    });
    function setMovies(movies,values={},retained=[],totals={},carry=null) {
      document.querySelector('#carry-feature').hidden=!carry;carryRadio.disabled=!carry;carryRadio.value=carry?.id||'';carryRadio.checked=!!carry&&values.featuredFilm===carry.id;document.querySelector('#carry-film-title').textContent=carry?.title||'';
      const legacy={'new-01':movies[0]?.id,'new-02':movies[1]?.id};
      available=movies.length;midpoint=(available-1)/2;carousel.hidden=!available;
      document.querySelector("#new-films-heading").hidden=!available;
      cards.forEach((card,i)=>{
        const movie=movies[i];card.hidden=!movie;card.querySelector("input").disabled=!movie;if(!movie){card.querySelector("input").checked=false;return;}card.dataset.filmValue=movie.id;
        const input=card.querySelector('input');input.value=movie.id;input.checked=(legacy[values.featuredFilm]||values.featuredFilm)===movie.id;
        setTitle(card.querySelector('h4'),movie.title);
        renderPoster(card.querySelector('.film-poster'),movie);
        card.querySelector('.film-box-office').hidden=!showBoxOffice;
        const output=card.querySelector('[data-box-office]');output.dataset.boxOffice=movie.id;output.setAttribute('aria-label',`《${movie.title}》本院累計票房`);output.textContent=(totals[movie.id]||0).toLocaleString('zh-TW');
      });
      specialRows.forEach(row=>{
        const select=row.querySelector('select'),saved=legacy[values[select.name]]||values[select.name]||'';
        const options=[new Option('選擇電影',''),...[...movies,...retained].map(m=>new Option(m.title,m.id))];
        select.replaceChildren(...options);select.value=saved;
      });
      const oldContainer=document.querySelector('.old-films');
      oldContainer.querySelectorAll('h4').forEach(title=>titleObserver.unobserve(title));
      oldContainer.replaceChildren(...retained.map(movie=>{
        const article=document.createElement('article');article.className='old-film';article.dataset.movieId=movie.id;
        const poster=document.createElement('div');poster.className='old-film-poster';
        renderPoster(poster,movie);
        const title=document.createElement('h4');setTitle(title,movie.title);
        const report=document.createElement('p');report.className='film-box-office';report.hidden=!showBoxOffice;const label=document.createElement('span');label.textContent='本院累計票房';const amount=document.createElement('span');amount.append('NT$ ');const output=document.createElement('output');output.dataset.boxOffice=movie.id;output.textContent=(totals[movie.id]||0).toLocaleString('zh-TW');output.setAttribute('aria-label',`《${movie.title}》本院累計票房`);amount.append(output);report.append(label,amount);article.append(poster,title,report);return article;
      }));
      oldContainer.hidden=!retained.length;document.querySelector('.old-films-heading').hidden=!retained.length;
      const selected=cards.findIndex(card=>card.querySelector('input').checked);browse(selected<0?midpoint:selected);
    }
    return {update,setMovies,
      titleFor(value){return value===carryRadio.value&&!carryRadio.disabled?document.querySelector('#carry-film-title').textContent:cards.find(card=>card.dataset.filmValue===value)?.querySelector('h4').textContent||'';}};
  }
  root.CinemaFilms = {OLD_FILMS,posterURL,screeningCapacity,sharePercentage,init};
})(globalThis);
