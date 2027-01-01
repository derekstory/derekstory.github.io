// Hand-keyed combat cels. Coordinates are source pixels, measured
// against the soles of the feet so cuts and recovery stay tied to the road.
(() => {
  'use strict';
  // [left, top, right, ground, root X, optional trim rectangle]. Row one is a full stride,
  // then ready, guard, windup, left cut, dash, jump, right cut, kneel.
  const atlases = {
    ren: [
      [24,8,343,346,180], [388,9,705,339,544], [753,8,1069,345,905], [1113,10,1432,346,1268],
      [25,365,326,713,181], [392,364,688,709,541], [752,366,1038,715,915], [1079,413,1438,711,1288],
      [19,817,338,1075,173], [387,722,622,1050,538], [726,759,1081,1074,883], [1116,817,1428,1060,1234]
    ],
    yuki: [
      [51,2,325,346,181], [421,4,688,346,548], [783,0,1052,343,912], [1163,0,1418,345,1278],
      [80,364,320,707,181], [395,372,689,698,545], [776,360,1000,707,889], [1068,410,1412,697,1282],
      [52,789,363,1072,180], [403,721,660,1052,534], [746,749,1124,1078,889], [1123,788,1407,1059,1245]
    ],
    daigo: [
      [59,3,323,331,162], [426,4,690,334,524], [787,4,1048,333,886], [1154,6,1415,331,1246],
      [72,365,332,708,168], [386,358,676,708,530], [758,359,1017,712,893], [1054,404,1435,690,1293],
      [26,792,355,1077,151], [377,722,631,1034,541], [712,765,1110,1075,866], [1141,812,1431,1076,1252]
    ],
    aya: [
      [36,4,322,343,188], [400,4,684,337,550], [762,5,1045,343,912], [1124,4,1407,331,1273],
      [35,363,308,706,187], [392,366,694,702,547], [758,364,1050,709,921], [1084,421,1443,697,1302],
      [17,807,353,1073,188], [371,714,644,1062,548], [707,754,1095,1074,903], [1104,813,1402,1073,1267]
    ],
    sora: [
      [43,5,347,339,200], [405,4,709,335,560], [767,5,1071,325,925], [1129,5,1433,329,1284],
      [45,360,333,683,192], [430,360,677,677,548], [775,355,1030,682,927], [1092,387,1420,673,1313],
      [8,760,361,1043,205], [394,701,643,1049,561], [731,724,1171,1073,905,[374,274,68,70]], [1107,799,1432,1058,1260,[0,10,71,30]]
    ],
    ash: [
      [22,7,326,339,190], [383,7,681,352,543], [744,7,1033,348,902], [1106,7,1399,353,1264],
      [27,365,311,718,182], [388,365,685,717,544], [786,361,1002,721,878], [1033,417,1440,720,1282],
      [8,789,345,1069,176], [384,728,658,1078,518], [717,762,1091,1077,862], [1131,812,1440,1080,1279]
    ],
    mist: [
      [36,1,336,349,187], [397,0,698,340,548], [760,0,1060,349,911], [1121,1,1422,350,1273],
      [46,357,313,708,185], [378,371,704,708,541], [739,353,1035,711,885], [1075,385,1442,711,1302],
      [6,752,356,1081,185], [424,714,682,1046,537], [718,756,1110,1077,898], [1110,796,1423,1078,1278]
    ],
    oni: [
      [12,3,334,351,195], [376,3,696,348,557], [738,3,1058,347,919], [1100,4,1419,346,1280],
      [19,362,313,714,191], [377,364,705,709,541], [773,362,999,721,893], [1096,376,1447,714,1256],
      [10,766,352,1081,189], [403,720,663,1069,532], [729,740,1106,1083,876], [1111,780,1426,1083,1284]
    ],
    lord: [
      [6,3,332,327,192], [375,4,694,337,554], [737,3,1059,337,917], [1113,3,1421,335,1280],
      [4,358,342,704,174], [376,356,695,704,530], [739,360,1043,705,862], [1050,399,1431,705,1283],
      [9,767,349,1076,185], [372,714,673,1063,520], [702,751,1109,1075,874], [1075,795,1446,1080,1272,[0,0,48,95]]
    ],
    fox: [
      [17,0,301,340,190], [383,0,661,335,551], [758,0,1022,341,915], [1129,0,1384,348,1279],
      [25,359,285,712,193], [389,360,690,709,540], [783,360,1040,716,900], [1079,377,1430,715,1302],
      [15,755,332,1075,193], [407,719,668,1077,547], [745,737,1112,1082,875,[318,280,60,70]], [1084,792,1435,1075,1289,[0,18,44,48]]
    ],
    jade: [
      [30,0,321,341,182], [390,0,683,341,544], [754,0,1045,342,906], [1114,0,1406,340,1269],
      [17,361,308,714,180], [400,365,690,702,545], [785,354,1046,719,902], [1068,395,1430,715,1288],
      [20,772,322,1063,171], [425,713,661,1054,538], [733,746,1091,1079,891], [1124,793,1419,1068,1275]
    ],
    crow: [
      [53,1,313,340,192], [410,3,672,336,546], [764,3,1018,337,899], [1115,7,1373,336,1251],
      [7,353,289,707,179], [387,345,685,699,538], [771,354,1016,717,881,[214,105,44,52]], [996,381,1436,704,1282,[0,168,36,55]],
      [23,778,335,1060,190], [388,702,661,1062,534], [700,749,1108,1085,838], [1111,794,1443,1077,1267]
    ],
    bone: [
      [55,2,326,342,184], [417,2,685,340,545], [784,2,1046,343,908], [1146,2,1409,342,1271],
      [29,355,283,702,181], [384,372,699,700,532], [779,356,1022,718,872], [1061,384,1422,703,1303],
      [31,749,345,1071,185], [397,715,688,1057,514], [719,746,1092,1080,857], [1113,739,1400,1072,1258]
    ],
    frost: [
      [8,3,336,346,184], [371,4,695,355,547], [733,4,1054,353,911], [1097,5,1417,356,1273],
      [6,358,311,710,182], [374,363,705,707,540], [774,362,1042,711,892], [1056,382,1437,718,1301],
      [4,742,343,1072,191], [393,719,651,1074,525], [713,735,1086,1082,861], [1085,760,1433,1067,1285]
    ],
    moon: [
      [15,2,347,343,185], [377,3,709,343,547], [739,2,1070,329,906], [1101,3,1433,344,1270],
      [26,359,338,695,182], [391,374,689,687,549], [772,343,1013,695,908], [1071,394,1443,678,1246],
      [5,750,357,1073,181], [391,699,696,1051,540], [716,733,1083,1072,902], [1095,799,1436,1065,1259]
    ],
    keeper: [
      [35,0,310,352,197], [395,0,668,327,556], [751,0,1027,327,915], [1108,0,1385,352,1273],
      [33,363,298,706,192], [399,356,683,700,548], [787,358,1016,720,895], [1051,375,1445,713,1296],
      [17,761,325,1074,194], [374,708,676,1067,523], [729,743,1103,1082,880], [1142,760,1437,1072,1275]
    ]
  };

  const opponentCels={
    tide0: [
      [10,14,282,313,166], [333,14,592,318,476], [645,0,948,309,804], [956,6,1262,320,1132], [1341,74,1581,318,1470],
      [14,326,288,616,151], [326,326,607,622,469], [637,320,947,617,786], [973,337,1284,625,1153], [1329,377,1603,625,1466],
      [1,632,300,950,147], [311,639,603,961,461], [608,619,949,960,789], [945,656,1312,963,1160], [1308,706,1619,952,1465]
    ],
    tide1: [
      [16,3,282,312,172], [332,5,595,311,488], [655,4,979,311,810], [976,9,1301,309,1183], [1336,30,1611,307,1473],
      [5,325,309,634,176], [313,331,606,637,496], [657,313,952,637,794], [952,348,1309,638,1177], [1337,368,1613,640,1478],
      [4,649,302,963,151], [323,661,626,962,473], [631,642,970,963,811], [980,675,1310,962,1160], [1323,733,1615,952,1474]
    ],
    tide2: [
      [15,8,308,313,170], [332,15,612,312,490], [667,9,933,309,792,[114,284,127,23]], [953,46,1286,310,1172], [1328,85,1605,302,1471],
      [10,325,309,626,175], [319,332,600,627,478], [640,304,918,624,795,[0,0,117,11]], [920,351,1293,625,1181,[0,239,29,51]], [1312,383,1607,625,1460],
      [28,645,279,959,163], [333,655,596,959,477], [638,638,906,958,791], [928,668,1283,959,1160], [1305,716,1606,942,1468]
    ],
    tide3: [
      [16,0,289,313,162,[119,289,72,25]], [323,3,585,309,480], [655,5,903,314,801], [962,5,1234,313,1096],
      [5,307,275,622,151,[[53,0,63,9],[196,0,60,9]]], [281,328,604,617,477], [630,334,973,615,776,[268,177,76,106]], [967,313,1231,618,1110,[0,89,25,105]],
      [7,622,298,921,152], [321,624,609,926,484], [639,623,915,936,788], [962,630,1233,928,1104],
      [5,932,300,1250,155,[235,136,62,51]], [255,959,627,1242,466,[[0,162,49,106],[349,210,30,75],[0,265,49,21]]], [614,967,968,1242,765,[[0,126,18,76],[313,172,44,102]]], [929,971,1253,1234,1094,[0,116,52,49]]
    ],
    forge0: [
      [39,28,295,304,177], [367,29,603,316,495], [670,4,941,307,809], [956,39,1275,318,1178], [1355,81,1571,307,1469],
      [43,333,291,611,170], [376,336,597,623,488], [670,315,929,614,800], [961,338,1265,628,1153], [1366,371,1566,616,1455],
      [14,633,304,965,158], [339,637,620,961,483], [644,630,947,955,796], [951,645,1303,964,1142], [1316,699,1605,953,1463]
    ],
    forge1: [
      [36,0,276,320,167], [362,3,602,320,490], [675,5,929,309,802], [971,21,1286,318,1187], [1354,65,1603,310,1460],
      [23,324,282,646,177], [320,330,613,639,482], [655,311,936,632,787,[245,112,42,97]], [918,350,1301,635,1152,[0,227,39,67]], [1318,350,1610,631,1455],
      [44,663,268,962,154], [360,668,581,963,474], [654,640,933,952,791], [966,671,1290,967,1154], [1350,732,1581,953,1463]
    ],
    forge2: [
      [20,5,279,306,171], [329,5,599,316,486], [641,2,953,312,801], [971,21,1287,317,1169], [1335,95,1615,312,1467],
      [14,321,290,632,163], [336,324,601,633,474], [628,319,940,626,791], [974,336,1299,637,1168], [1307,370,1610,632,1465],
      [19,650,274,959,163], [327,650,588,966,473], [621,634,922,958,786], [950,684,1283,960,1149], [1305,726,1613,958,1448]
    ],
    forge3: [
      [13,2,274,307,159], [351,4,585,298,470], [663,6,901,308,781], [955,3,1234,307,1079],
      [48,314,279,616,162], [301,329,614,613,468], [640,331,935,615,785], [962,355,1222,607,1094],
      [12,628,305,934,160], [338,627,602,932,476], [651,627,917,935,792], [950,634,1244,934,1092],
      [8,941,284,1250,154], [279,958,613,1251,465], [633,953,942,1250,769,[265,224,52,69]], [915,984,1250,1241,1093,[0,58,52,72]]
    ],
    dusk0: [
      [18,9,278,293,178], [349,16,616,301,513], [678,8,932,298,803], [957,16,1282,305,1167], [1323,96,1604,304,1471],
      [49,317,286,617,168], [363,320,599,623,488], [662,313,935,622,795], [958,325,1288,630,1152], [1331,398,1592,623,1461],
      [37,630,293,959,171], [345,634,612,962,482], [633,620,938,958,792], [956,648,1281,967,1173], [1319,691,1613,959,1461]
    ],
    dusk1: [
      [23,13,284,306,147], [340,9,589,305,464], [642,7,966,304,792], [986,24,1307,307,1179], [1367,83,1605,303,1470],
      [6,326,289,626,150], [310,338,612,641,472], [639,305,935,635,785], [959,354,1312,653,1174], [1341,400,1612,635,1477],
      [11,647,282,951,139], [313,652,594,959,457], [619,644,934,958,782], [972,669,1300,960,1183], [1334,722,1602,956,1458]
    ],
    dusk2: [
      [50,7,285,295,169], [351,9,590,296,488], [659,5,938,292,795], [975,19,1299,295,1181], [1347,59,1593,293,1476],
      [16,305,290,627,165], [341,307,596,630,482], [650,305,944,626,790,[78,268,127,55]], [959,322,1294,632,1154], [1327,330,1604,632,1465],
      [41,635,271,957,151], [353,637,583,958,474], [640,615,932,956,795,[[0,0,77,17],[171,0,122,17]]], [958,646,1280,958,1170], [1338,695,1604,955,1459]
    ],
    dusk3: [
      [17,4,293,307,155], [320,8,612,308,473], [657,11,933,313,786], [958,7,1234,306,1100],
      [5,313,298,620,152], [321,344,601,619,471], [633,353,933,625,777], [951,381,1249,610,1102],
      [17,625,298,933,158], [322,625,598,934,472], [639,626,930,937,786], [954,629,1246,932,1099],
      [7,942,297,1248,152], [311,961,610,1249,484], [628,971,943,1249,767,[297,213,20,68]], [938,1012,1251,1244,1105,[0,0,19,89]]
    ],
    sky0: [
      [38,6,272,321,161], [346,7,604,324,471], [673,6,934,316,817], [965,13,1305,322,1165], [1363,61,1605,310,1460],
      [14,324,312,611,161], [338,329,624,616,476], [653,316,960,616,803], [965,325,1305,615,1172], [1345,370,1604,611,1472],
      [14,623,292,965,146], [337,630,603,959,473], [653,621,941,958,801], [975,638,1278,962,1154], [1324,671,1603,948,1457]
    ],
    sky1: [
      [10,4,304,293,180], [326,5,615,313,487], [638,2,963,306,797,[289,72,40,23]], [930,8,1311,306,1141,[0,168,39,103]], [1320,4,1616,293,1472],
      [5,316,291,631,159], [325,322,596,648,468], [636,311,944,635,790,[[288,70,23,75],[66,319,184,6]]], [924,328,1296,640,1143,[0,274,27,38]], [1348,350,1602,638,1471],
      [16,659,297,965,155], [329,659,610,963,469], [632,630,950,965,790,[[4,0,61,6],[230,0,76,6]]], [952,672,1283,968,1134], [1295,728,1609,957,1452]
    ],
    sky2: [
      [35,0,284,301,169], [352,0,619,315,495], [665,7,941,306,813], [961,25,1287,309,1141], [1305,108,1615,313,1467],
      [0,321,298,633,154], [326,319,619,633,478], [640,305,930,628,786], [944,340,1290,633,1120], [1319,376,1618,628,1472],
      [25,632,282,968,146], [340,633,591,970,458], [628,627,939,964,776], [952,638,1275,968,1122], [1306,676,1614,967,1464]
    ],
    sky3: [
      [13,0,292,302,153], [328,0,604,303,469], [652,5,916,308,781], [956,0,1233,305,1092],
      [9,305,292,617,153], [325,337,610,615,460], [643,343,939,617,786], [956,393,1244,607,1096],
      [9,623,306,934,164], [324,624,603,931,464], [642,624,929,938,780], [952,621,1241,930,1099],
      [9,934,300,1253,161], [321,971,628,1250,463], [625,964,943,1249,781], [943,963,1248,1248,1098]
    ]
  };

  // On asymmetrical figures, alternate leg leads without moving the sword,
  // cloak or arm to the wrong side. Cache once, never inside the frame loop.
  const reverseStride = {
    daigo: {2:[887,109,79], 3:[1249,109,79]},
    ash:   {2:[899,154,47], 3:[1260,155,43]},
    oni:   {2:[911,138,48], 3:[1274,183,56]},
    lord:  {2:[915,153,41], 3:[1278,165,43]},
    crow: { 2:[899,116,57], 3:[1251,132,57] },
    frost: { 2:[908,151,59], 3:[1270,170,61] },
    moon: { 2:[909,114,53] },
    keeper: { 2:[914,160,66], 3:[1272,171,71] },
    tide0: { 1:[475,140,55], 11:[460,785,70] },
    tide1: { 6:[495,491,62], 11:[476,778,44] },
    tide2: { 1:[492,148,61], 6:[488,460,61], 11:[483,769,42] },
    tide3: { 10:[788,778,54] },
    forge0: { 1:[488,159,54], 6:[481,454,53] },
    forge1: { 1:[492,147,59] },
    forge2: { 1:[486,124,51], 11:[469,769,48] },
    forge3: { 2:[779,144,56], 10:[789,773,54] },
    dusk0: { 6:[483,456,45], 11:[480,784,58] },
    dusk1: { 1:[465,136,47], 6:[477,468,49] },
    dusk2: { 1:[481,149,39], 11:[476,775,52] },
    dusk3: { 2:[786,145,54], 10:[788,764,47] },
    sora: { 2:[923,150,48], 3:[1282,150,48] },
    sky0: { 1:[482,160,53], 6:[478,466,45] },
    sky1: { 1:[479,148,45], 6:[471,475,58], 11:[468,802,38] },
    sky2: { 1:[491,144,53], 11:[468,793,45] },
    sky3: { 2:[779,148,43] }
  };

  function cel(image, name, index, box=atlases[name][index]) {
    const [x,y,right,floor,root,trim] = box;
    const w=right-x, h=floor-y, region=reverseStride[name]?.[index];
    const data = {image,x,y,w,h,dx:x-root};
    if (!region && !trim) return data;
    const buffer=document.createElement('canvas');
    buffer.width=w;
    buffer.height=h;
    const pen=buffer.getContext('2d');
    pen.drawImage(image,x,y,w,h,0,0,w,h);
    if (region) {
      const [axis,top,radius]=region;
      const left=axis-x-radius, beyond=name==='lord'?14:24;
      const tier=opponentCels[name]?h*.64:218-y;
      pen.beginPath();
      pen.moveTo(left,top-y);
      pen.lineTo(left+2*radius,top-y);
      pen.lineTo(left+2*radius+12,tier);
      pen.lineTo(left+2*radius+beyond,tier+28);
      pen.lineTo(left+2*radius+beyond,h);
      pen.lineTo(left-beyond,h);
      pen.lineTo(left-beyond,tier+28);
      pen.lineTo(left-12,tier);
      pen.clip();
      pen.clearRect(0,tier+8,w,h);
      pen.translate(2*(axis-x),0);
      pen.scale(-1,1);
      pen.drawImage(image,x,y,w,h,0,0,w,h);
    } else {
      // The tip of the adjacent blade extends into this cell's empty corner.
      for(const gap of Array.isArray(trim[0])?trim:[trim])pen.clearRect(...gap);
    }
    return {...data,image:buffer,x:0,y:0};
  }

  const heroNames=['ren','yuki','daigo','aya','sora'];
  const homeRoster=Object.keys(atlases).filter(name=>!heroNames.includes(name));
  const cast=[];
  function sprite(name){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      image.onload=()=>{
        // Capture each sheet once, before the first combat frame that needs it.
        if(window.createImageBitmap)resolve(createImageBitmap(image).catch(()=>image));
        else resolve(image);
      };
      image.onerror=()=>reject(new Error('Unable to load fighter '+name));
      const path='assets/fighters/'+name+'.webp';
      image.src=window.embeddedArt?.[path]||path;
    });
  }
  async function actor(name){
    const image=await sprite(name);
    return atlases[name].map((_,i)=>cel(image,name,i));
  }
  const baseReady=Promise.all(heroNames.map(async (name,id)=>{cast[id]=await actor(name)}));

  // Each campaign has three sheets of foot soldiers and one boss sheet.
  // Rows 1–3 on each soldier sheet share the same five key poses. Each
  // boss uses two rows with eight poses, including guard and reverse cuts.
  const sheets=[null,'tide','forge','dusk','sky'];
  const kinds=[[0,1,2],[4,5,6],[7,8,9],[10,3]];
  // Frame slots follow the same run, ready, block and attack order as Ren.
  const soldier=[0,0,1,1,0,2,2,3,1,2,3,4];
  const commander=[1,1,2,2,0,3,4,5,1,4,6,7];
  async function opponents(campaign){
    if(!campaign)return Promise.all(homeRoster.map(actor));
    const enemies=[];
    await Promise.all(kinds.map(async (group,sheet)=>{
      const name=sheets[campaign]+sheet;
      const image=await sprite(name);
      const frames=opponentCels[name].map((box,i)=>cel(image,name,i,box));
      const boss=sheet===3,sequence=boss?commander:soldier;
      group.forEach((id,row)=>{
        const start=row*(boss?8:5);
        enemies[id]=sequence.map(index=>frames[start+index]);
      });
    }));
    return enemies;
  }
  // Only the active campaign keeps decoded enemy textures. If a player
  // switches the guide before a load finishes, the newest request wins.
  let selected=-1,enemies,loading;
  function prepare(campaign=0){
    if(campaign===selected)return loading;
    selected=campaign;
    enemies=null;
    const pending=Promise.all([ready,opponents(campaign)]).then(([,result])=>{
      if(loading===pending)enemies=result;
    }).catch(error=>{
      if(loading===pending)selected=-1;
      throw error;
    });
    loading=pending;
    return pending;
  }

  // The slide, kick and thrust have wider silhouettes than the running
  // poses. Pin each to the hips and trim the tips of neighboring weapons.
  const actionCels=[
    [[0,178,595,423,274,.43,[[535,0,80,94]]],[548,3,1072,381,808,.83,[[0,284,56,110]]],[1078,122,1727,423,1370,.63]],
    [[6,596,601,891,275,.49,[[540,0,70,116]]],[558,436,1064,819,807,.83,[[0,291,49,105]]],[1061,550,1727,885,1365,.67]],
    [[0,147,587,451,248,.49,[[470,0,125,115]]],[488,0,1078,382,764,.82,[[0,298,102,91],[497,301,105,92]]],[1000,66,1726,440,1310,.71,[[0,0,93,159]]]],
    [[0,647,670,902,291,.43,[[484,0,196,73],[578,70,112,80]]],[508,447,1079,810,780,.82,[[0,275,64,100]]],[1046,556,1726,891,1361,.68,[[0,0,50,84]]]],
    [[3,105,593,379,332,0.5],[592,12,1101,392,823,0.81],[1108,81,1726,388,1370,0.67],[11,471,543,883,256,0.83],[561,432,1172,829,857,0.85],[1196,421,1564,882,1425,1]]
  ];
  const techniques=[];
  const actionSheets=[[0,1],[2,3],[4]];
  const ready=Promise.all([baseReady,...actionSheets.map(async (ids,sheet)=>{
    const image=await sprite('arts'+sheet);
    for(const id of ids){
      techniques[id]=actionCels[id].map(([x,y,end,feet,hip,ratio,trim=[]])=>{
        const buffer=document.createElement('canvas');
        const w=buffer.width=end-x,h=buffer.height=feet-y;
        const pen=buffer.getContext('2d');
        pen.drawImage(image,x,y,w,h,0,0,w,h);
        for(const box of trim)pen.clearRect(...box);
        return {image:buffer,x:0,y:0,w,h,dx:x-hip,ratio};
      });
    }
  })]);

  const PI=Math.PI;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const rise=(t,a,b)=>{const v=clamp((t-a)/(b-a));return v*v*(3-2*v)};
  const jump=(t,a,b)=>Math.sin(clamp((t-a)/(b-a))*PI);
  // Poses with long overhead sword silhouettes need a little extra room.
  const size=[1,1,1,1,1,1.06,1.1,1.02,1.03,1.13,1.04,1];

  function draw(ctx,isHero,id,feetX,feetY,height,pose,progress=0,mirror=false,campaign=0) {
    const frames=isHero?cast[id]:campaign===selected&&enemies?.[id];
    if (!frames || !(height>0)) return;
    const t=clamp(progress);
    let frame=4, lean=0, shift=0, lift=0;
    switch (pose) {
      case 'run': {
        const phase=2*PI*t;
        frame=Math.floor(t*4)%4;
        shift=.016*Math.cos(phase);
        lean=-.026*Math.cos(phase)+.006*Math.sin(phase);
        lift=.029*Math.abs(Math.sin(phase));
        break;
      }
      case 'windup':
        frame=t<.12?4:t<.35?5:6;
        lean=.052*rise(t,0,.84);
        shift=.025*rise(t,0,.73);
        break;
      case 'dash':
        frame=t<.83?8:0;
        lean=.057*jump(t,0,1);
        lift=.043*jump(t,.1,.84);
        break;
      case 'jump':
        frame=t<.10?8:t<.69?9:t<.87?0:8;
        lean=.125*Math.cos(t*PI)-.03;
        shift=.036*jump(t,0,1);
        break;
      case 'slide':
        frame=t<.07?8:t<.82?12:t<.94?11:8;
        lean=.05*Math.sin(t*PI*2);
        shift=-.105*jump(t,0,1);
        break;
      case 'burst':
        frame=t<.11?5:t<.24?8:t<.67?14:t<.88?10:4;
        shift=-.09*jump(t,.1,.79);
        lift=.06*jump(t,.08,.63);
        break;
      case 'quick':
      case 'jab':
      case 'catch':
        frame=t<.11?8:t<.81?(pose==='jab'?14:pose==='catch'?5:7):6;
        shift=-.057*jump(t,0,.63);
        lean=-.072*jump(t,0,.71);
        break;
      case 'kick':
        frame=t<.09?8:t<.22?9:t<.71?13:t<.84?9:8;
        lift=.24*jump(t,.06,.85);
        lean=-.22*jump(t,.08,.44)+.125*jump(t,.44,.84);
        shift=-.125*jump(t,.12,.87);
        break;
      case 'reverse':
        frame=t<.19?5:t<.36?8:t<.79?10:4;
        lean=.16*Math.sin(PI*2*t);
        shift=.066*jump(t,.21,.82);
        break;
      case 'thrust':
      case 'riposte':
        frame=t<.17?(pose==='riposte'?5:6):t<.29?8:t<.74?14:t<.92?7:4;
        shift=-.105*jump(t,.14,.73);
        lean=.085*jump(t,0,.22)-.05*jump(t,.22,.78);
        break;
      case 'vault':
        frame=t<.1?8:t<.38?13:t<.51?9:t<.85?10:8;
        lift=.32*jump(t,.05,.78);
        lean=.26*Math.sin(t*PI*2);
        break;
      case 'cleave':
        frame=t<.28?6:t<.53?7:t<.87?14:5;
        shift=-.09*jump(t,.18,.93);
        lean=.12*jump(t,0,.28)-.12*jump(t,.28,.61);
        break;
      case 'guard':
        frame=t<.5?5:t<.8?10:4;
        shift=.044*jump(t,.44,.86);
        lean=-.095*jump(t,0,.49)+.068*jump(t,.49,.91);
        break;
      case 'slash':
        // Draw back, accelerate through contact, settle on the front foot.
        frame=t<.24?6:t<.75?7:t<.92?5:4;
        shift=.029*jump(t,0,.24)-.047*jump(t,.24,.87);
        lean=.082*jump(t,0,.24)-.065*jump(t,.24,.63);
        break;
      case 'heavy':
        frame=t<.105?8:t<.44?9:t<.79?7:t<.94?5:4;
        lift=.23*jump(t,.075,.48);
        lean=.125*jump(t,.055,.4)-.11*jump(t,.36,.79);
        shift=-.052*jump(t,.33,.84);
        break;
      case 'spin':
        frame=t<.11?8:t<.24?6:t<.4?7:t<.56?9:t<.85?10:5;
        lift=.123*jump(t,.1,.65);
        shift=-.079*jump(t,.16,.47)+.082*jump(t,.47,.88);
        lean=.16*Math.sin(PI*4*t);
        break;
      case 'dead':
        frame=t<.07?4:11;
        lean=-.072*jump(t,0,.43)+.062*rise(t,.39,.95);
        lift=.093*jump(t,0,.31);
        break;
      case 'hurt':
        frame=t<.12?4:t<.71?11:t<.89?5:4;
        shift=.048*jump(t,0,.96);
        lean=.086*jump(t,0,.78);
        lift=.056*jump(t,0,.38);
        break;
      default:
        lean=.012*Math.sin(2*PI*t);
    }
    if(isHero&&id===4){
      // Sora pairs her opening stroke with a second cut from the other hand.
      if(pose==='spin'){
        frame=t<.11?8:t<.24?6:t<.4?7:t<.57?16:t<.85?15:5;
      }else if(pose==='heavy'&&t>=.105&&t<.44)frame=17;
      else if(pose==='vault'&&t>=.38&&t<.61)frame=16;
      else if(pose==='cleave'&&t>=.53&&t<.87)frame=15;
      else if(pose==='burst'&&t>=.40&&t<.67)frame=15;
      else if(pose==='riposte'&&t>=.74&&t<.92)frame=15;
    }
    if(!isHero&&campaign){
      // Each school has a different approach and attack. Heavy fighters
      // plant both feet before impact, light ones spring off the back foot.
      const boss=id===10||id===3,heavy=id===2||id===5||id===8;
      const airborne=id===1||id===6||(id===9&&campaign!==3);
      const phase=2*PI*t;
      if(pose==='run'){
        if(airborne){
          shift=.037*Math.cos(phase);
          lift=.075+.055*Math.sin(phase);
          lean=-.063*Math.cos(phase);
        }else if(heavy){
          shift=.037*Math.cos(phase);
          lift=.048*Math.abs(Math.sin(phase));
          lean=-.049*Math.cos(phase);
        }else{
          lift=.063*Math.abs(Math.sin(phase));
          lean=-.04*Math.cos(phase);
        }
        if(campaign===1&&airborne){
          // The sea spirits weave in wide, gliding arcs.
          shift+=.051*Math.sin(phase);
        }else if(campaign===2&&heavy){
          // Forge machines spend most of their stride planted.
          lift=.052*Math.abs(Math.sin(phase))**4;
        }else if(campaign===4){
          // Sky warriors skip across the road in pairs of quick steps.
          const wingbeat=Math.sin(phase*2);
          lift+=airborne?.052*(1+wingbeat):.024*wingbeat*wingbeat;
          shift+=.036*wingbeat;
        }else if(campaign===3){
          // Wraiths drift. The one-legged umbrella hops on its sandal.
          lift=id===6?.18*jump(t,.08,.91):lift+.028*(1+Math.sin(phase));
        }
      }else if(pose==='windup'){
        if(heavy){
          frame=t<.19?2:t<.41?0:6;
          lift=.064*jump(t,.16,.63);
          shift=.064*rise(t,.35,.91);
        }else if(airborne){
          frame=t<.19?0:t<.49?2:6;
          lift=.055+.13*rise(t,.17,.76);
          shift=.073*jump(t,.1,.84);
          lean=.109*Math.sin(phase*.44);
        }else if(boss){
          frame=t<.11?4:t<.42?5:6;
          lean=.09*rise(t,.14,.78);
        }
      }else if(pose==='slash'){
        if(boss){
          frame=t<.24?6:t<.65?7:t<.89?10:4;
          shift=.042*jump(t,0,.24)-.093*jump(t,.24,.65)+.05*jump(t,.65,.93);
          lean=.12*Math.sin(2*phase);
        }else if(heavy){
          shift=.064*jump(t,0,.25)-.092*jump(t,.25,.85);
          lift=.09*jump(t,0,.42);
        }else if(airborne){
          lift=.185*(1-rise(t,0,.68));
          shift=-.13*jump(t,.1,.82);
          lean=-.183*jump(t,.1,.65);
        }else{
          lift=.065*jump(t,.06,.54);
          shift=-.121*jump(t,.19,.89);
        }
      }else if(pose==='idle'&&boss){
        frame=t>.43&&t<.66?5:4;
        lift=(campaign===3?.066:.016)*jump(t,0,1);
      }
    }

    if(!isHero&&frame>=12)frame=frame===13?9:frame===12?11:7;
    const f=frame>=12?techniques[id][frame-12]:frames[frame];
    const scale=f.ratio?height*f.ratio/f.h:height*size[frame]/(frame<4?f.h:frames[4].h);
    const dir=mirror?-1:1;
    ctx.save();
    ctx.translate(feetX+dir*height*shift,feetY-height*lift);
    // Sky bosses begin their two-hit finisher by crossing the near side.
    const reverse=frame>=12||(!isHero&&campaign===4&&(id===10||id===3)&&frame===7);
    ctx.scale((reverse?-dir:dir)*scale,scale);
    ctx.rotate(lean);
    ctx.drawImage(f.image,f.x,f.y,f.w,f.h,f.dx,-f.h,f.w,f.h);
    ctx.restore();
  }

  // Indexed by the original chapter chart IDs. Ren uses the battle roster.
  const names=[
    null,
    ['Reef Raider','Flying Fish','Crab Knight','Dragon of the Deep','Narwhal Lancer','Shellback','Manta Shade','Sharkblade','Walrus Sentinel','Jellyfish Oracle','Pearl Diver'],
    ['Ash Miner','Jet Imp','Ore Crusher','Iron Sovereign','Cinder Scout','Gear Golem','Brass Hornet','Sawblade','Furnace Giant','Steam Phantom','Bronze Warden'],
    ['Paper Samurai','Moth Dancer','Lion Guardian','Lady of the Eclipse','Cat Duelist','Puppet Giant','Umbrella Ghost','Willow Reaper','Bell Ogre','Mirror Maiden','Mask Weaver'],
    ['Starblade','Boltwing','Cloudbreaker','Lord of the Firmament','Comet Rider','Thunder Beast','Wind Serpent','Void Reaper','Zodiac Titan','Aurora Maiden','Keeper of the North Star']
  ];
  window.Fighters={ready,draw,names,prepare};
})();
