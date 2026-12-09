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
// 패턴 제작(자체 디자인) 목록. art = 펼친 디자인 원본, wear = 미리 만들어 둔 착용 컷.
window.SEED_DESIGNS = [
  {id:'design-p1a', category:'design', label:'올리브 래티스 프레임', slug:'Olive-Lattice-Frame', title:'LATTICE FRAME · OLIVE', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p1a-bawal.jpg', shawl:'assets/designs/p1a-shawl.jpg'}, wear:[]},
  {id:'design-p1b', category:'design', label:'슬레이트 블루 래티스 프레임', slug:'Slate-Blue-Lattice-Frame', title:'LATTICE FRAME · SLATE BLUE', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p1b-bawal.jpg', shawl:'assets/designs/p1b-shawl.jpg'}, wear:[]},
  {id:'design-p2a', category:'design', label:'네이비 스타 보더', slug:'Navy-Star-Border', title:'STAR BORDER · NAVY', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p2a-bawal.jpg', shawl:'assets/designs/p2a-shawl.jpg'}, wear:[]},
  {id:'design-p2b', category:'design', label:'에스프레소 스타 보더', slug:'Espresso-Star-Border', title:'STAR BORDER · ESPRESSO', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p2b-bawal.jpg', shawl:'assets/designs/p2b-shawl.jpg'}, wear:[]},
  {id:'design-p3a', category:'design', label:'차콜 핀스트라이프 프레임', slug:'Charcoal-Pinstripe-Frame', title:'PINSTRIPE FRAME · CHARCOAL', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p3a-bawal.jpg', shawl:'assets/designs/p3a-shawl.jpg'}, wear:[]},
  {id:'design-p3b', category:'design', label:'모카 핀스트라이프 프레임', slug:'Mocha-Pinstripe-Frame', title:'PINSTRIPE FRAME · MOCHA', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p3b-bawal.jpg', shawl:'assets/designs/p3b-shawl.jpg'}, wear:[]},
  {id:'design-p4a', category:'design', label:'딥 그린 도트 프레임', slug:'Deep-Green-Dot-Frame', title:'DOT FRAME · DEEP GREEN', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p4a-bawal.jpg', shawl:'assets/designs/p4a-shawl.jpg'}, wear:[]},
  {id:'design-p4b', category:'design', label:'잉크 그레이 도트 프레임', slug:'Ink-Gray-Dot-Frame', title:'DOT FRAME · INK GRAY', sub:'PATTERN DESIGN', company:'MODESTRY ON', width:'', comp:'', price:'', art:{bawal:'assets/designs/p4b-bawal.jpg', shawl:'assets/designs/p4b-shawl.jpg'}, wear:[]}
];
// 정면 착용 형태 템플릿. holeW = 얼굴 개구부 폭(px, 800×1000 기준) → 실제 약 14cm로 환산해 패턴 스케일을 맞춥니다.
window.DRAPES = {
  S:[{id:'S01',name:'긴 대각선 드레이프',holeW:132,cx:397,cy:150,Lref:153},{id:'S02',name:'짧은 어깨 감싸기',holeW:223,cx:385,cy:269,Lref:164},{id:'S03',name:'뒤로 내린 한쪽 꼬리',holeW:203,cx:432,cy:298,Lref:154},{id:'S04',name:'층진 옆단',holeW:181,cx:382,cy:217,Lref:177},{id:'S05',name:'넓게 떨어지는 앞단',holeW:155,cx:376,cy:192,Lref:171}],
  B:[{id:'B01',name:'길고 좁은 앞단',holeW:148,cx:401,cy:222,Lref:164},{id:'B02',name:'짧고 넓은 대각선',holeW:196,cx:371,cy:222,Lref:165},{id:'B03',name:'앞단을 접고 뒤로 내린 삼각 끝',holeW:226,cx:399,cy:309,Lref:165},{id:'B04',name:'목을 감싼 짧은 앞단',holeW:176,cx:388,cy:254,Lref:156},{id:'B05',name:'목을 감싸고 뒤로 겹친 삼각 접기',holeW:371,cx:420,cy:470,Lref:160}]
};
