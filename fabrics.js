// 기본 원단 목록. 새 원단을 영구 반영하려면 이 파일에 항목을 추가하고 assets/fabrics/ 에 사진을 넣으면 됩니다.
window.SEED_FABRICS = [
  {id:'seed-jq-pink', category:'jacquard', label:'핑크 자카드', slug:'Pink-Jacquard', title:'PINK', sub:'JACQUARD', company:'DREAM TEX', width:'56-58"', comp:'', price:'8,800', photoCm:4.5, src:'assets/fabrics/jq-pink.jpg'},
  {id:'seed-jq-seafoam', category:'jacquard', label:'시폼 자카드', slug:'Seafoam-Jacquard', title:'SEAFOAM', sub:'JACQUARD', company:'DREAM TEX', width:'56-58"', comp:'', price:'8,800', photoCm:4.5, src:'assets/fabrics/jq-seafoam.jpg'},
  {id:'seed-jq-mineral', category:'jacquard', label:'미네랄 자카드', slug:'Mineral-Jacquard', title:'MINERAL', sub:'JACQUARD', company:'DREAM TEX', width:'56-58"', comp:'', price:'8,800', photoCm:4.5, src:'assets/fabrics/jq-mineral.jpg'},
  {id:'seed-jq-lavender', category:'jacquard', label:'라벤더 자카드', slug:'Lavender-Jacquard', title:'LAVENDER', sub:'JACQUARD', company:'DREAM TEX', width:'56-58"', comp:'', price:'8,800', photoCm:4.5, src:'assets/fabrics/jq-lavender.jpg'},
  {id:'seed-st-gray-black', category:'stripe', label:'그레이 블랙 스트라이프', slug:'Gray-Black-Stripe', title:'란느 S.T', sub:'NEW ITEM', company:'MIRACLE TEXTILE', width:'56"', comp:'T:50% / C:50%', price:'5,500', photoCm:4.5, src:'assets/fabrics/st-gray-black.jpg'},
  {id:'seed-st-ivory-black', category:'stripe', label:'아이보리 블랙 스트라이프', slug:'Ivory-Black-Stripe', title:'란느 S.T', sub:'NEW ITEM', company:'MIRACLE TEXTILE', width:'56"', comp:'T:50% / C:50%', price:'5,500', photoCm:4.5, src:'assets/fabrics/st-ivory-black.jpg'},
  {id:'seed-st-blue-gray', category:'stripe', label:'블루 그레이 스트라이프', slug:'Blue-Gray-Stripe', title:'란느 S.T', sub:'NEW ITEM', company:'MIRACLE TEXTILE', width:'56"', comp:'T:50% / C:50%', price:'5,500', photoCm:4.5, src:'assets/fabrics/st-blue-gray.jpg'},
  {id:'seed-st-beige-blue', category:'stripe', label:'베이지 블루 스트라이프', slug:'Beige-Blue-Stripe', title:'란느 S.T', sub:'NEW ITEM', company:'MIRACLE TEXTILE', width:'56"', comp:'T:50% / C:50%', price:'5,500', photoCm:4.5, src:'assets/fabrics/st-beige-blue.jpg'}
];
// 정면 착용 형태 템플릿. holeW = 얼굴 개구부 폭(px, 800×1000 기준) → 실제 약 14cm로 환산해 패턴 스케일을 맞춥니다.
window.DRAPES = {
  S:[{id:'S01',name:'긴 대각선 드레이프',holeW:132,cx:397,cy:150,Lref:153},{id:'S02',name:'짧은 어깨 감싸기',holeW:223,cx:385,cy:269,Lref:164},{id:'S03',name:'뒤로 내린 한쪽 꼬리',holeW:203,cx:432,cy:298,Lref:154},{id:'S04',name:'층진 옆단',holeW:181,cx:382,cy:217,Lref:177},{id:'S05',name:'넓게 떨어지는 앞단',holeW:155,cx:376,cy:192,Lref:171}],
  B:[{id:'B01',name:'길고 좁은 앞단',holeW:148,cx:401,cy:222,Lref:164},{id:'B02',name:'짧고 넓은 대각선',holeW:196,cx:371,cy:222,Lref:165},{id:'B03',name:'앞단을 접고 뒤로 내린 삼각 끝',holeW:226,cx:399,cy:309,Lref:165},{id:'B04',name:'목을 감싼 짧은 앞단',holeW:176,cx:388,cy:254,Lref:156},{id:'B05',name:'목을 감싸고 뒤로 겹친 삼각 접기',holeW:371,cx:420,cy:470,Lref:160}]
};
