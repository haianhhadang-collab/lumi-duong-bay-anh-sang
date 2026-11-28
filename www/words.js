// Bộ từ vựng theo chủ đề cho game Lumi (gốc chung với Word Runners, Lumi có thêm mức khó, nhóm và cụm từ).
// Mỗi mục: [tiếng Anh, tiếng Việt, hình (emoji), mức: 1 dễ · 2 trung bình · 3 khó]
// Thêm chủ đề: chép một khối { id, group, en, vi, icon, color, words } và điền từ. group là id trong GROUPS.
window.GROUPS = [
  { id: "animals", vi: "Con vật", en: "Animals" },
  { id: "food", vi: "Ăn uống", en: "Food" },
  { id: "around", vi: "Quanh em", en: "Around me" },
  { id: "people", vi: "Con người", en: "People" },
  { id: "world", vi: "Thế giới quanh ta", en: "Our world" },
  { id: "ideas", vi: "Khái niệm", en: "Ideas" },
  { id: "stories", vi: "Truyện và lễ hội", en: "Stories & holidays" },
  { id: "phrases", vi: "Cụm từ", en: "Phrases" }
];
window.TOPICS = [
  { id: "animals", group: "animals", en: "Animals", vi: "Con vật", icon: "🐶", color: "#B9772F", words: [
    ["dog", "con chó", "🐶", 1], ["cat", "con mèo", "🐱", 1], ["bird", "con chim", "🐦", 1],
    ["fish", "con cá", "🐟", 1], ["cow", "con bò", "🐄", 1], ["pig", "con lợn", "🐷", 1],
    ["duck", "con vịt", "🦆", 1], ["chicken", "con gà", "🐔", 1], ["horse", "con ngựa", "🐴", 1],
    ["rabbit", "con thỏ", "🐰", 1], ["mouse", "con chuột", "🐭", 1], ["frog", "con ếch", "🐸", 1],
    ["sheep", "con cừu", "🐑", 1], ["goat", "con dê", "🐐", 1], ["donkey", "con lừa", "🫏", 2],
    ["puppy", "chó con", "🐶", 2], ["kitten", "mèo con", "🐱", 2], ["hamster", "chuột hamster", "🐹", 3],
    ["goose", "con ngỗng", "🪿", 2], ["buffalo", "con trâu", "🐃", 3], ["lamb", "cừu non", "🐑", 2],
    ["pony", "ngựa con", "🐴", 2]
  ]},
  { id: "wild", group: "animals", en: "Wild animals", vi: "Thú hoang dã", icon: "🦁", color: "#D98A00", words: [
    ["lion", "con sư tử", "🦁", 1], ["tiger", "con hổ", "🐯", 1], ["elephant", "con voi", "🐘", 3],
    ["monkey", "con khỉ", "🐒", 1], ["bear", "con gấu", "🐻", 1], ["zebra", "con ngựa vằn", "🦓", 1],
    ["giraffe", "con hươu cao cổ", "🦒", 2], ["snake", "con rắn", "🐍", 1], ["fox", "con cáo", "🦊", 1],
    ["panda", "con gấu trúc", "🐼", 1], ["kangaroo", "con chuột túi", "🦘", 3], ["crocodile", "con cá sấu", "🐊", 3],
    ["deer", "con hươu", "🦌", 2], ["camel", "lạc đà", "🐫", 2], ["wolf", "chó sói", "🐺", 2],
    ["hippo", "hà mã", "🦛", 2], ["rhino", "tê giác", "🦏", 3], ["gorilla", "khỉ đột", "🦍", 3],
    ["koala", "gấu túi", "🐨", 2], ["squirrel", "con sóc", "🐿️", 3], ["hedgehog", "con nhím", "🦔", 3],
    ["leopard", "con báo", "🐆", 3], ["dinosaur", "khủng long", "🦖", 3]
  ]},
  { id: "ocean", group: "animals", en: "Sea animals", vi: "Sinh vật biển", icon: "🐳", color: "#2560CC", words: [
    ["whale", "con cá voi", "🐳", 2], ["shark", "con cá mập", "🦈", 2], ["dolphin", "con cá heo", "🐬", 2],
    ["octopus", "con bạch tuộc", "🐙", 3], ["crab", "con cua", "🦀", 1], ["turtle", "con rùa", "🐢", 2],
    ["jellyfish", "con sứa", "🪼", 3], ["shrimp", "con tôm", "🦐", 2], ["seal", "con hải cẩu", "🦭", 2],
    ["squid", "con mực", "🦑", 2], ["shell", "vỏ sò", "🐚", 2], ["penguin", "chim cánh cụt", "🐧", 2],
    ["starfish", "sao biển", "⭐", 3], ["coral", "san hô", "🪸", 2], ["lobster", "tôm hùm", "🦞", 3],
    ["otter", "rái cá", "🦦", 2], ["oyster", "con hàu", "🦪", 3], ["pufferfish", "cá nóc", "🐡", 3],
    ["tropical fish", "cá nhiệt đới", "🐠", 3]
  ]},
  { id: "insects", group: "animals", en: "Bugs", vi: "Côn trùng", icon: "🐝", color: "#C99700", words: [
    ["bee", "con ong", "🐝", 1], ["ant", "con kiến", "🐜", 1], ["butterfly", "con bướm", "🦋", 3],
    ["ladybug", "con bọ rùa", "🐞", 2], ["spider", "con nhện", "🕷️", 2], ["snail", "con ốc sên", "🐌", 2],
    ["worm", "con sâu", "🪱", 1], ["fly", "con ruồi", "🪰", 2], ["mosquito", "con muỗi", "🦟", 3],
    ["cricket", "con dế", "🦗", 2], ["beetle", "con bọ cánh cứng", "🪲", 2], ["caterpillar", "con sâu bướm", "🐛", 3],
    ["grasshopper", "châu chấu", "🦗", 3], ["firefly", "đom đóm", "✨", 2], ["moth", "bướm đêm", "🦋", 2],
    ["cockroach", "con gián", "🪳", 3], ["scorpion", "bọ cạp", "🦂", 3], ["bug", "con bọ", "🐛", 1],
    ["wasp", "ong bắp cày", "🐝", 2]
  ]},
  { id: "birds", group: "animals", en: "Birds", vi: "Các loài chim", icon: "🦜", color: "#4FB0E8", words: [
    ["owl", "con cú", "🦉", 1], ["parrot", "con vẹt", "🦜", 2], ["eagle", "đại bàng", "🦅", 2],
    ["swan", "thiên nga", "🦢", 2], ["peacock", "con công", "🦚", 3], ["flamingo", "chim hồng hạc", "🦩", 3],
    ["dove", "chim bồ câu", "🕊️", 2], ["chick", "gà con", "🐤", 1], ["rooster", "gà trống", "🐓", 2],
    ["turkey", "gà tây", "🦃", 2], ["feather", "lông chim", "🪶", 3], ["crow", "con quạ", "🐦‍⬛", 2],
    ["sparrow", "chim sẻ", "🐦", 3], ["nest", "tổ chim", "🪺", 1], ["wing", "đôi cánh", "🪽", 2],
    ["beak", "mỏ chim", "🐤", 2]
  ]},
  { id: "fruits", group: "food", en: "Fruits", vi: "Trái cây", icon: "🍎", color: "#E8463A", words: [
    ["apple", "quả táo", "🍎", 1], ["banana", "quả chuối", "🍌", 1], ["orange", "quả cam", "🍊", 1],
    ["grape", "quả nho", "🍇", 2], ["strawberry", "quả dâu tây", "🍓", 3], ["watermelon", "quả dưa hấu", "🍉", 3],
    ["lemon", "quả chanh", "🍋", 1], ["pear", "quả lê", "🍐", 1], ["mango", "quả xoài", "🥭", 1],
    ["pineapple", "quả dứa", "🍍", 3], ["cherry", "quả anh đào", "🍒", 2], ["coconut", "quả dừa", "🥥", 2],
    ["peach", "quả đào", "🍑", 2], ["kiwi", "quả kiwi", "🥝", 2], ["avocado", "quả bơ", "🥑", 3],
    ["blueberry", "quả việt quất", "🫐", 3], ["melon", "dưa lưới", "🍈", 2], ["olive", "quả ô liu", "🫒", 3],
    ["chestnut", "hạt dẻ", "🌰", 3]
  ]},
  { id: "food", group: "food", en: "Food & drinks", vi: "Đồ ăn, thức uống", icon: "🍕", color: "#E8590C", words: [
    ["bread", "bánh mì", "🍞", 1], ["rice", "cơm", "🍚", 1], ["egg", "quả trứng", "🥚", 1],
    ["milk", "sữa", "🥛", 1], ["water", "nước", "💧", 1], ["cake", "bánh ngọt", "🍰", 1],
    ["pizza", "bánh pizza", "🍕", 1], ["cheese", "phô mai", "🧀", 2], ["noodles", "mì sợi", "🍜", 2],
    ["juice", "nước ép", "🧃", 1], ["candy", "kẹo", "🍬", 1], ["ice cream", "kem", "🍦", 2],
    ["chicken", "thịt gà", "🍗", 1], ["soup", "món canh", "🍲", 1], ["cookie", "bánh quy", "🍪", 2],
    ["carrot", "cà rốt", "🥕", 2], ["sandwich", "bánh mì kẹp", "🥪", 3], ["hamburger", "bánh hăm-bơ-gơ", "🍔", 3],
    ["hot dog", "bánh mì xúc xích", "🌭", 2], ["French fries", "khoai tây chiên", "🍟", 3], ["chocolate", "sô-cô-la", "🍫", 3],
    ["honey", "mật ong", "🍯", 2], ["butter", "bơ", "🧈", 2], ["salad", "rau trộn", "🥗", 2],
    ["popcorn", "bỏng ngô", "🍿", 3], ["pancake", "bánh kếp", "🥞", 3], ["tea", "trà", "🍵", 1],
    ["coffee", "cà phê", "☕", 2], ["meat", "thịt", "🥩", 1], ["donut", "bánh vòng", "🍩", 2],
    ["peanut", "hạt lạc", "🥜", 2]
  ]},
  { id: "vegetables", group: "food", en: "Vegetables", vi: "Rau củ", icon: "🥕", color: "#13804A", words: [
    ["carrot", "củ cà rốt", "🥕", 2], ["corn", "bắp ngô", "🌽", 1], ["potato", "củ khoai tây", "🥔", 2],
    ["tomato", "quả cà chua", "🍅", 2], ["onion", "củ hành", "🧅", 2], ["garlic", "củ tỏi", "🧄", 3],
    ["cucumber", "quả dưa chuột", "🥒", 3], ["pepper", "quả ớt chuông", "🫑", 2], ["mushroom", "cây nấm", "🍄", 3],
    ["broccoli", "súp lơ xanh", "🥦", 3], ["peas", "đậu Hà Lan", "🫛", 2], ["eggplant", "quả cà tím", "🍆", 3],
    ["pumpkin", "bí ngô", "🎃", 2], ["bean", "hạt đậu", "🫘", 1], ["chili", "ớt cay", "🌶️", 2],
    ["sweet potato", "khoai lang", "🍠", 3], ["ginger", "củ gừng", "🫚", 3], ["cabbage", "bắp cải", "🥬", 2]
  ]},
  { id: "kitchen", group: "food", en: "Kitchen", vi: "Nhà bếp", icon: "🍳", color: "#E89A4F", words: [
    ["spoon", "cái thìa", "🥄", 1], ["fork", "cái dĩa", "🍴", 1], ["knife", "con dao", "🔪", 2],
    ["chopsticks", "đôi đũa", "🥢", 3], ["plate", "cái đĩa", "🍽️", 2], ["bowl", "cái bát", "🥣", 1],
    ["glass", "cốc thủy tinh", "🥛", 2], ["pan", "cái chảo", "🍳", 1], ["pot", "cái nồi", "🍲", 1],
    ["bottle", "cái chai", "🍾", 2], ["fridge", "tủ lạnh", "🧊", 3], ["teapot", "ấm trà", "🫖", 3],
    ["salt", "muối", "🧂", 1], ["jar", "cái lọ", "🫙", 2], ["mug", "cốc có quai", "☕", 2],
    ["napkin", "khăn giấy", "🧻", 2], ["lunch box", "hộp cơm", "🍱", 3]
  ]},
  { id: "school", group: "around", en: "School", vi: "Trường học", icon: "🎒", color: "#2560CC", words: [
    ["book", "quyển sách", "📖", 1], ["pen", "cái bút mực", "🖊️", 1], ["pencil", "bút chì", "✏️", 2],
    ["ruler", "thước kẻ", "📏", 2], ["bag", "cặp sách", "🎒", 1], ["scissors", "cái kéo", "✂️", 3],
    ["crayon", "bút sáp màu", "🖍️", 2], ["paper", "tờ giấy", "📄", 2], ["computer", "máy tính", "💻", 3],
    ["clock", "đồng hồ", "🕐", 2], ["notebook", "quyển vở", "📓", 3], ["school", "trường học", "🏫", 2],
    ["map", "bản đồ", "🗺️", 1], ["globe", "quả địa cầu", "🌍", 3], ["paintbrush", "cọ vẽ", "🖌️", 3],
    ["paper clip", "kẹp giấy", "📎", 3], ["pin", "đinh ghim", "📌", 1], ["test", "bài kiểm tra", "📝", 2],
    ["desk", "bàn học", "🪑", 1]
  ]},
  { id: "home", group: "around", en: "My home", vi: "Ngôi nhà", icon: "🏠", color: "#B9772F", words: [
    ["house", "ngôi nhà", "🏠", 1], ["door", "cửa ra vào", "🚪", 1], ["bed", "cái giường", "🛏️", 1],
    ["chair", "cái ghế", "🪑", 1], ["window", "cửa sổ", "🪟", 2], ["lamp", "cái đèn", "💡", 1],
    ["sofa", "ghế sô pha", "🛋️", 1], ["bath", "bồn tắm", "🛁", 2], ["key", "chìa khóa", "🔑", 2],
    ["phone", "điện thoại", "📱", 2], ["television", "ti vi", "📺", 3], ["cup", "cái cốc", "☕", 1],
    ["mirror", "cái gương", "🪞", 2], ["toilet", "nhà vệ sinh", "🚽", 2], ["shower", "vòi sen", "🚿", 2],
    ["soap", "xà phòng", "🧼", 2], ["toothbrush", "bàn chải đánh răng", "🪥", 3], ["broom", "cái chổi", "🧹", 2],
    ["basket", "cái giỏ", "🧺", 2], ["ladder", "cái thang", "🪜", 2], ["garden", "khu vườn", "🏡", 2],
    ["candle", "cây nến", "🕯️", 2]
  ]},
  { id: "clothes", group: "around", en: "Clothes", vi: "Quần áo", icon: "👕", color: "#7C4DDB", words: [
    ["shirt", "áo sơ mi", "👕", 2], ["dress", "váy liền", "👗", 2], ["hat", "cái mũ", "🎩", 1],
    ["cap", "mũ lưỡi trai", "🧢", 2], ["shoes", "đôi giày", "👟", 2], ["socks", "đôi tất", "🧦", 2],
    ["jeans", "quần bò", "👖", 2], ["coat", "áo khoác", "🧥", 1], ["glasses", "kính mắt", "👓", 2],
    ["scarf", "khăn quàng", "🧣", 2], ["gloves", "găng tay", "🧤", 2], ["boots", "đôi ủng", "👢", 2],
    ["shorts", "quần đùi", "🩳", 2], ["sandals", "dép xăng-đan", "🩴", 3], ["tie", "cà vạt", "👔", 1],
    ["ring", "chiếc nhẫn", "💍", 1], ["necklace", "vòng cổ", "📿", 3], ["handbag", "túi xách", "👜", 3],
    ["crown", "vương miện", "👑", 2]
  ]},
  { id: "toys", group: "around", en: "Toys", vi: "Đồ chơi", icon: "🧸", color: "#D6336C", words: [
    ["ball", "quả bóng", "⚽", 1], ["doll", "búp bê", "🪆", 1], ["kite", "con diều", "🪁", 1],
    ["robot", "người máy", "🤖", 2], ["teddy bear", "gấu bông", "🧸", 2], ["yo-yo", "con quay yo-yo", "🪀", 2],
    ["puzzle", "trò xếp hình", "🧩", 2], ["balloon", "bóng bay", "🎈", 2], ["drum", "cái trống", "🥁", 1],
    ["blocks", "khối xếp hình", "🧱", 2], ["guitar", "đàn ghi-ta", "🎸", 2], ["train", "tàu hỏa đồ chơi", "🚂", 1],
    ["toy car", "ô tô đồ chơi", "🚗", 2], ["dice", "xúc xắc", "🎲", 2], ["bubbles", "bong bóng xà phòng", "🫧", 3],
    ["cards", "bộ bài", "🃏", 2], ["game", "trò chơi", "🎮", 1], ["chess", "cờ vua", "♟️", 2],
    ["skateboard", "ván trượt", "🛹", 3], ["scooter", "xe trượt", "🛴", 3]
  ]},
  { id: "transport", group: "around", en: "Transport", vi: "Phương tiện", icon: "🚗", color: "#2560CC", words: [
    ["car", "ô tô", "🚗", 1], ["bus", "xe buýt", "🚌", 1], ["bike", "xe đạp", "🚲", 1],
    ["train", "tàu hỏa", "🚆", 1], ["plane", "máy bay", "✈️", 1], ["boat", "con thuyền", "⛵", 1],
    ["ship", "con tàu", "🚢", 1], ["truck", "xe tải", "🚚", 2], ["taxi", "xe taxi", "🚕", 1],
    ["motorbike", "xe máy", "🏍️", 3], ["helicopter", "trực thăng", "🚁", 3], ["rocket", "tên lửa", "🚀", 2],
    ["ambulance", "xe cứu thương", "🚑", 3], ["fire truck", "xe cứu hỏa", "🚒", 3], ["police car", "xe cảnh sát", "🚓", 3],
    ["tractor", "máy kéo", "🚜", 3], ["subway", "tàu điện ngầm", "🚇", 3], ["canoe", "thuyền ca-nô", "🛶", 2],
    ["tram", "xe điện", "🚋", 2]
  ]},
  { id: "places", group: "around", en: "Places", vi: "Nơi chốn", icon: "🏙️", color: "#9A7BE8", words: [
    ["park", "công viên", "🏞️", 1], ["zoo", "sở thú", "🦓", 1], ["farm", "nông trại", "🚜", 1],
    ["bank", "ngân hàng", "🏦", 2], ["hospital", "bệnh viện", "🏥", 3], ["library", "thư viện", "📚", 3],
    ["supermarket", "siêu thị", "🛒", 3], ["restaurant", "nhà hàng", "🍽️", 3], ["cinema", "rạp chiếu phim", "🎬", 2],
    ["airport", "sân bay", "🛫", 2], ["museum", "bảo tàng", "🏛️", 2], ["playground", "sân chơi", "🎠", 3],
    ["bakery", "tiệm bánh", "🥐", 2], ["castle", "lâu đài", "🏰", 2], ["shop", "cửa hàng", "🏪", 1],
    ["church", "nhà thờ", "⛪", 2], ["temple", "ngôi đền", "🛕", 2], ["pool", "bể bơi", "🏊", 1],
    ["hotel", "khách sạn", "🏨", 2], ["post office", "bưu điện", "🏤", 3], ["bridge", "cây cầu", "🌉", 2],
    ["city", "thành phố", "🏙️", 1], ["village", "làng quê", "🏘️", 3], ["stadium", "sân vận động", "🏟️", 3],
    ["station", "nhà ga", "🚉", 3]
  ]},
  { id: "body", group: "people", en: "My body", vi: "Cơ thể", icon: "🖐️", color: "#E8590C", words: [
    ["eye", "con mắt", "👁️", 1], ["ear", "cái tai", "👂", 1], ["nose", "cái mũi", "👃", 1],
    ["mouth", "cái miệng", "👄", 2], ["hand", "bàn tay", "✋", 1], ["foot", "bàn chân", "🦶", 1],
    ["leg", "cái chân", "🦵", 1], ["arm", "cánh tay", "💪", 1], ["tooth", "cái răng", "🦷", 2],
    ["hair", "mái tóc", "💇", 1], ["finger", "ngón tay", "☝️", 2], ["face", "khuôn mặt", "🙂", 1],
    ["tongue", "cái lưỡi", "👅", 3], ["brain", "bộ não", "🧠", 3], ["heart", "quả tim", "🫀", 3],
    ["lungs", "lá phổi", "🫁", 3], ["bone", "khúc xương", "🦴", 2], ["muscle", "cơ bắp", "💪", 3],
    ["thumb", "ngón tay cái", "👍", 3], ["nail", "móng tay", "💅", 2]
  ]},
  { id: "family", group: "people", en: "Family", vi: "Gia đình", icon: "👪", color: "#D6336C", words: [
    ["mother", "mẹ", "👩", 1], ["father", "bố", "👨", 1], ["baby", "em bé", "👶", 1],
    ["sister", "chị gái, em gái", "👧", 1], ["brother", "anh trai, em trai", "👦", 1], ["grandma", "bà", "👵", 2],
    ["grandpa", "ông", "👴", 2], ["family", "gia đình", "👪", 1], ["friend", "bạn bè", "🧑‍🤝‍🧑", 1],
    ["boy", "con trai", "🧒", 1], ["girl", "con gái", "👧", 1], ["teacher", "cô giáo, thầy giáo", "🧑‍🏫", 1],
    ["aunt", "cô, dì", "👩", 3], ["uncle", "chú, bác", "👨", 3], ["cousin", "anh chị em họ", "🧒", 3],
    ["parents", "bố mẹ", "👪", 2], ["twins", "anh em sinh đôi", "👯", 3]
  ]},
  { id: "jobs", group: "people", en: "Jobs", vi: "Nghề nghiệp", icon: "🧑‍🚒", color: "#E8590C", words: [
    ["doctor", "bác sĩ", "🧑‍⚕️", 1], ["teacher", "giáo viên", "🧑‍🏫", 1], ["farmer", "nông dân", "🧑‍🌾", 2],
    ["cook", "đầu bếp", "🧑‍🍳", 2], ["police", "cảnh sát", "👮", 2], ["firefighter", "lính cứu hỏa", "🧑‍🚒", 3],
    ["pilot", "phi công", "🧑‍✈️", 2], ["singer", "ca sĩ", "🧑‍🎤", 2], ["artist", "họa sĩ", "🧑‍🎨", 2],
    ["builder", "thợ xây", "👷", 2], ["astronaut", "phi hành gia", "🧑‍🚀", 3], ["scientist", "nhà khoa học", "🧑‍🔬", 3],
    ["nurse", "y tá", "💉", 2], ["dentist", "nha sĩ", "🦷", 3], ["driver", "tài xế", "🚗", 2],
    ["mechanic", "thợ sửa máy", "🔧", 3], ["vet", "bác sĩ thú y", "🐾", 2], ["fisherman", "ngư dân", "🎣", 3],
    ["dancer", "vũ công", "💃", 2], ["writer", "nhà văn", "✍️", 2], ["mail carrier", "người đưa thư", "📬", 3],
    ["photographer", "thợ chụp ảnh", "📷", 3]
  ]},
  { id: "actions", group: "people", en: "Actions", vi: "Hành động", icon: "🏃", color: "#7C4DDB", words: [
    ["run", "chạy", "🏃", 1], ["swim", "bơi", "🏊", 1], ["dance", "nhảy múa", "💃", 2],
    ["sing", "hát", "🎤", 1], ["read", "đọc", "📖", 1], ["write", "viết", "✍️", 2],
    ["sleep", "ngủ", "😴", 2], ["eat", "ăn", "🍽️", 1], ["drink", "uống", "🥤", 2],
    ["climb", "leo trèo", "🧗", 2], ["ride", "đạp xe", "🚴", 1], ["paint", "vẽ tranh", "🎨", 2],
    ["wave", "vẫy tay", "👋", 2], ["clap", "vỗ tay", "👏", 2], ["walk", "đi bộ", "🚶", 1],
    ["cry", "khóc", "😢", 1], ["laugh", "cười to", "😂", 2], ["smile", "mỉm cười", "😊", 2],
    ["cook", "nấu ăn", "🍳", 2], ["play", "chơi", "🎮", 1], ["kick", "đá bóng", "🦵", 2],
    ["throw", "ném", "⚾", 2], ["catch", "bắt", "🧤", 2], ["fly", "bay", "🕊️", 1],
    ["push", "đẩy", "👐", 3], ["pull", "kéo", "🪢", 3], ["hug", "ôm", "🤗", 2],
    ["think", "suy nghĩ", "🤔", 3]
  ]},
  { id: "feelings", group: "people", en: "Feelings", vi: "Cảm xúc", icon: "😊", color: "#C99700", words: [
    ["happy", "vui vẻ", "😊", 1], ["sad", "buồn", "😢", 1], ["angry", "tức giận", "😠", 2],
    ["scared", "sợ hãi", "😨", 3], ["tired", "mệt mỏi", "😫", 2], ["surprised", "ngạc nhiên", "😮", 3],
    ["sleepy", "buồn ngủ", "🥱", 2], ["sick", "bị ốm", "🤒", 2], ["hungry", "đói bụng", "🤤", 2],
    ["cold", "lạnh", "🥶", 1], ["hot", "nóng", "🥵", 1], ["love", "yêu thương", "🥰", 2],
    ["excited", "háo hức", "🤩", 3], ["bored", "buồn chán", "😒", 2], ["proud", "tự hào", "🏅", 3],
    ["shy", "ngại ngùng", "🙈", 3], ["worried", "lo lắng", "😟", 3], ["thirsty", "khát nước", "🥤", 2],
    ["full", "no bụng", "😋", 2], ["brave", "dũng cảm", "🦸", 3], ["funny", "buồn cười", "🤪", 2]
  ]},
  { id: "sports", group: "people", en: "Sports", vi: "Thể thao", icon: "⚽", color: "#4FC46E", words: [
    ["football", "bóng đá", "⚽", 2], ["basketball", "bóng rổ", "🏀", 3], ["tennis", "quần vợt", "🎾", 2],
    ["badminton", "cầu lông", "🏸", 3], ["swimming", "bơi lội", "🏊", 2], ["running", "chạy bộ", "🏃", 2],
    ["cycling", "đạp xe", "🚴", 2], ["skating", "trượt băng", "⛸️", 2], ["boxing", "đấm bốc", "🥊", 2],
    ["golf", "đánh gôn", "⛳", 1], ["volleyball", "bóng chuyền", "🏐", 3], ["karate", "võ ka-ra-tê", "🥋", 2],
    ["table tennis", "bóng bàn", "🏓", 3], ["baseball", "bóng chày", "⚾", 3], ["skiing", "trượt tuyết", "⛷️", 3],
    ["surfing", "lướt sóng", "🏄", 3], ["fishing", "câu cá", "🎣", 2], ["yoga", "yoga", "🧘", 1],
    ["archery", "bắn cung", "🏹", 3], ["climbing", "leo núi", "🧗", 3], ["gymnastics", "thể dục dụng cụ", "🤸", 3]
  ]},
  { id: "music", group: "people", en: "Music", vi: "Âm nhạc", icon: "🎵", color: "#E85FA8", words: [
    ["piano", "đàn piano", "🎹", 1], ["guitar", "đàn ghi-ta", "🎸", 1], ["violin", "đàn vi-ô-lông", "🎻", 2],
    ["drum", "cái trống", "🥁", 1], ["trumpet", "kèn trumpet", "🎺", 2], ["saxophone", "kèn saxophone", "🎷", 3],
    ["microphone", "micro", "🎤", 3], ["song", "bài hát", "🎶", 1], ["music", "âm nhạc", "🎵", 2],
    ["headphones", "tai nghe", "🎧", 3], ["radio", "đài radio", "📻", 2], ["bell", "cái chuông", "🔔", 1],
    ["note", "nốt nhạc", "🎼", 2], ["speaker", "cái loa", "🔊", 2], ["accordion", "đàn xếp", "🪗", 3]
  ]},
  { id: "nature", group: "world", en: "Weather & nature", vi: "Thời tiết, thiên nhiên", icon: "🌈", color: "#13804A", words: [
    ["sun", "mặt trời", "☀️", 1], ["moon", "mặt trăng", "🌙", 1], ["star", "ngôi sao", "⭐", 1],
    ["cloud", "đám mây", "☁️", 2], ["rain", "mưa", "🌧️", 1], ["snow", "tuyết", "❄️", 1],
    ["wind", "gió", "🌬️", 1], ["tree", "cái cây", "🌳", 1], ["flower", "bông hoa", "🌸", 2],
    ["rainbow", "cầu vồng", "🌈", 2], ["sea", "biển", "🌊", 1], ["mountain", "ngọn núi", "⛰️", 3],
    ["fire", "ngọn lửa", "🔥", 1], ["leaf", "chiếc lá", "🍃", 1], ["river", "dòng sông", "🏞️", 2],
    ["forest", "khu rừng", "🌲", 2], ["grass", "bãi cỏ", "🌱", 1], ["rock", "hòn đá", "🪨", 1],
    ["sky", "bầu trời", "🌌", 1], ["volcano", "núi lửa", "🌋", 3], ["desert", "sa mạc", "🏜️", 3]
  ]},
  { id: "space", group: "world", en: "Space", vi: "Vũ trụ", icon: "🪐", color: "#5F6FE8", words: [
    ["sun", "mặt trời", "☀️", 1], ["moon", "mặt trăng", "🌙", 1], ["star", "ngôi sao", "⭐", 1],
    ["planet", "hành tinh", "🪐", 2], ["earth", "Trái Đất", "🌍", 2], ["rocket", "tên lửa", "🚀", 2],
    ["astronaut", "phi hành gia", "🧑‍🚀", 3], ["alien", "người ngoài hành tinh", "👽", 2], ["comet", "sao chổi", "☄️", 2],
    ["galaxy", "dải ngân hà", "🌌", 3], ["telescope", "kính thiên văn", "🔭", 3], ["satellite", "vệ tinh", "🛰️", 3],
    ["UFO", "đĩa bay", "🛸", 1], ["Mars", "sao Hỏa", "🔴", 3], ["shooting star", "sao băng", "🌠", 3],
    ["eclipse", "nhật thực", "🌑", 3]
  ]},
  { id: "beach", group: "world", en: "At the beach", vi: "Bãi biển", icon: "🏖️", color: "#3FC8D8", words: [
    ["beach", "bãi biển", "🏖️", 1], ["wave", "con sóng", "🌊", 1], ["island", "hòn đảo", "🏝️", 2],
    ["sailboat", "thuyền buồm", "⛵", 3], ["umbrella", "ô che nắng", "⛱️", 3], ["sunglasses", "kính râm", "🕶️", 3],
    ["swimsuit", "đồ bơi", "🩱", 3], ["sandcastle", "lâu đài cát", "🏰", 3], ["palm tree", "cây dừa", "🌴", 2],
    ["surfboard", "ván lướt sóng", "🏄", 3], ["sunscreen", "kem chống nắng", "🧴", 3], ["sun hat", "mũ đi biển", "👒", 2],
    ["sand", "cát", "🏖️", 1], ["bucket", "cái xô", "🪣", 2], ["seagull", "chim mòng biển", "🐦", 3]
  ]},
  { id: "weather", group: "world", en: "Weather", vi: "Thời tiết", icon: "⛅", color: "#6FB7E8", words: [
    ["sunny", "trời nắng", "☀️", 2], ["rainy", "trời mưa", "🌧️", 2], ["cloudy", "nhiều mây", "☁️", 2],
    ["windy", "có gió", "🌬️", 2], ["snowy", "có tuyết", "🌨️", 2], ["foggy", "có sương mù", "🌫️", 3],
    ["stormy", "có bão", "⛈️", 3], ["warm", "ấm áp", "🌤️", 2], ["cool", "mát mẻ", "🍃", 2],
    ["thunder", "sấm", "🌩️", 3], ["lightning", "tia chớp", "⚡", 3], ["weather", "thời tiết", "🌦️", 3],
    ["ice", "băng đá", "🧊", 1], ["tornado", "lốc xoáy", "🌪️", 3]
  ]},
  { id: "colors", group: "ideas", en: "Colors", vi: "Màu sắc", icon: "🎨", color: "#7C4DDB", words: [
    ["red", "màu đỏ", "🔴", 1], ["blue", "màu xanh dương", "🔵", 1], ["yellow", "màu vàng", "🟡", 2],
    ["green", "màu xanh lá", "🟢", 1], ["orange", "màu cam", "🟠", 1], ["purple", "màu tím", "🟣", 2],
    ["brown", "màu nâu", "🟤", 1], ["black", "màu đen", "⚫", 1], ["white", "màu trắng", "⚪", 1],
    ["pink", "màu hồng", "🩷", 1], ["gray", "màu xám", "🩶", 1], ["silver", "màu bạc", "🥈", 3],
    ["gold", "màu vàng kim", "🥇", 3], ["colorful", "nhiều màu", "🌈", 3]
  ]},
  { id: "numbers", group: "ideas", en: "Numbers", vi: "Con số", icon: "🔢", color: "#13804A", words: [
    ["one", "số một", "1", 1], ["two", "số hai", "2", 1], ["three", "số ba", "3", 1],
    ["four", "số bốn", "4", 1], ["five", "số năm", "5", 1], ["six", "số sáu", "6", 1],
    ["seven", "số bảy", "7", 1], ["eight", "số tám", "8", 1], ["nine", "số chín", "9", 1],
    ["ten", "số mười", "10", 1], ["eleven", "số mười một", "11", 3], ["twelve", "số mười hai", "12", 3],
    ["twenty", "số hai mươi", "20", 2], ["hundred", "một trăm", "100", 3], ["zero", "số không", "0", 1],
    ["thirteen", "số mười ba", "13", 3], ["fourteen", "số mười bốn", "14", 3], ["fifteen", "số mười lăm", "15", 3],
    ["sixteen", "số mười sáu", "16", 3], ["thirty", "số ba mươi", "30", 2], ["fifty", "số năm mươi", "50", 2],
    ["thousand", "số một nghìn", "1000", 3]
  ]},
  { id: "shapes", group: "ideas", en: "Shapes", vi: "Hình khối", icon: "🔷", color: "#2560CC", words: [
    ["circle", "hình tròn", "⬤", 1], ["square", "hình vuông", "■", 1], ["triangle", "hình tam giác", "▲", 3],
    ["star", "ngôi sao", "★", 1], ["heart", "hình trái tim", "♥", 1], ["diamond", "hình thoi", "◆", 3],
    ["rectangle", "hình chữ nhật", "▬", 3], ["oval", "hình bầu dục", "⬮", 2], ["cross", "dấu cộng", "✚", 2],
    ["arrow", "mũi tên", "➜", 2], ["cube", "hình lập phương", "🧊", 3], ["line", "đường thẳng", "➖", 1],
    ["crescent", "hình trăng khuyết", "🌙", 3], ["spiral", "hình xoắn ốc", "🌀", 3], ["cone", "hình nón", "🍦", 3]
  ]},
  { id: "directions", group: "ideas", en: "Directions", vi: "Phương hướng", icon: "🧭", color: "#1D2B53", words: [
    ["left", "bên trái", "⬅️", 1], ["right", "bên phải", "➡️", 2], ["up", "lên trên", "⬆️", 1],
    ["down", "xuống dưới", "⬇️", 1], ["stop", "dừng lại", "🛑", 1], ["go", "đi tiếp", "🟢", 1],
    ["in", "ở trong", "📥", 2], ["out", "ra ngoài", "📤", 2], ["back", "quay lại", "🔙", 2],
    ["top", "trên đỉnh", "🔝", 2], ["turn", "rẽ, quay", "🔄", 2], ["jump", "nhảy lên", "🦘", 1],
    ["forward", "tiến lên", "⏩", 2], ["north", "phía bắc", "🧭", 3], ["around", "vòng quanh", "🔄", 3]
  ]},
  { id: "opposites", group: "ideas", en: "Opposites", vi: "Từ trái nghĩa", icon: "↔️", color: "#E8C84F", words: [
    ["big", "to", "🐘", 1], ["small", "nhỏ", "🐭", 1], ["long", "dài", "🐍", 1],
    ["short", "ngắn", "✂️", 2], ["fast", "nhanh", "🐆", 1], ["slow", "chậm", "🐢", 1],
    ["tall", "cao", "🦒", 1], ["old", "cũ, già", "👴", 1], ["new", "mới", "✨", 1],
    ["open", "mở", "📖", 2], ["close", "đóng", "📕", 2], ["heavy", "nặng", "🏋️", 2],
    ["clean", "sạch", "🧼", 2], ["dirty", "bẩn", "🐷", 2], ["hard", "cứng", "🪨", 2],
    ["soft", "mềm", "🧸", 2], ["light", "nhẹ", "🪶", 3], ["wet", "ướt", "💦", 2],
    ["dry", "khô", "🏜️", 2], ["loud", "ồn ào", "📢", 3], ["quiet", "yên lặng", "🤫", 3],
    ["early", "sớm", "🌅", 3], ["late", "muộn", "⏰", 3]
  ]},
  { id: "time", group: "ideas", en: "Days & time", vi: "Ngày và giờ", icon: "📅", color: "#7FA8E8", words: [
    ["Monday", "thứ Hai", "📅", 2], ["Tuesday", "thứ Ba", "📅", 3], ["Wednesday", "thứ Tư", "📅", 3],
    ["Thursday", "thứ Năm", "📅", 3], ["Friday", "thứ Sáu", "📅", 2], ["Saturday", "thứ Bảy", "📅", 3],
    ["Sunday", "Chủ nhật", "📅", 2], ["morning", "buổi sáng", "🌅", 2], ["afternoon", "buổi chiều", "🌤️", 3],
    ["evening", "buổi tối", "🌆", 2], ["today", "hôm nay", "📍", 1], ["tomorrow", "ngày mai", "⏭️", 3],
    ["yesterday", "hôm qua", "⏮️", 3], ["week", "tuần", "🗓️", 1], ["day", "ngày", "☀️", 1],
    ["night", "ban đêm", "🌙", 1], ["month", "tháng", "📅", 2], ["year", "năm", "🗓️", 2],
    ["hour", "giờ", "⏰", 2], ["minute", "phút", "⏱️", 3], ["weekend", "cuối tuần", "🎉", 3],
    ["noon", "buổi trưa", "🌞", 3]
  ]},
  { id: "fantasy", group: "stories", en: "Fairy tales", vi: "Truyện cổ tích", icon: "🧚", color: "#C58BF2", words: [
    ["king", "nhà vua", "👑", 1], ["queen", "hoàng hậu", "♕", 2], ["prince", "hoàng tử", "🤴", 2],
    ["princess", "công chúa", "👸", 2], ["dragon", "con rồng", "🐉", 2], ["unicorn", "kỳ lân", "🦄", 3],
    ["fairy", "nàng tiên", "🧚", 2], ["wizard", "phù thủy", "🧙", 3], ["giant", "người khổng lồ", "🗿", 3],
    ["monster", "quái vật", "👾", 2], ["ghost", "con ma", "👻", 1], ["pirate", "cướp biển", "🏴‍☠️", 3],
    ["treasure", "kho báu", "💰", 3], ["magic", "phép thuật", "✨", 2], ["mermaid", "nàng tiên cá", "🧜", 3],
    ["superhero", "siêu anh hùng", "🦸", 3], ["magic wand", "đũa phép", "🪄", 3]
  ]},
  { id: "holidays", group: "stories", en: "Seasons & holidays", vi: "Mùa và lễ hội", icon: "🎉", color: "#FF8F6B", words: [
    ["spring", "mùa xuân", "🌸", 2], ["summer", "mùa hè", "🌞", 2], ["autumn", "mùa thu", "🍂", 3],
    ["winter", "mùa đông", "❄️", 2], ["party", "bữa tiệc", "🥳", 2], ["gift", "món quà", "🎁", 1],
    ["fireworks", "pháo hoa", "🎆", 3], ["lantern", "đèn lồng", "🏮", 3], ["Christmas", "lễ Giáng sinh", "🎄", 3],
    ["mooncake", "bánh trung thu", "🥮", 3], ["lucky money", "tiền lì xì", "🧧", 3], ["costume", "đồ hóa trang", "🎭", 3],
    ["card", "tấm thiệp", "💌", 1], ["flag", "lá cờ", "🚩", 1], ["lion dance", "múa lân", "🦁", 3]
  ]},
  { id: "greetings", group: "phrases", en: "Greetings", vi: "Chào hỏi", icon: "👋", color: "#FF9F7C", words: [
    ["hello", "xin chào", "👋", 1], ["goodbye", "tạm biệt", "🙋", 1], ["thank you", "cảm ơn", "🙏", 1],
    ["sorry", "xin lỗi", "😔", 1], ["please", "làm ơn", "🥺", 1], ["good morning", "chào buổi sáng", "🌅", 2],
    ["good night", "chúc ngủ ngon", "🌙", 2], ["how are you?", "bạn khỏe không?", "🤗", 2], ["I'm fine", "mình khỏe", "😊", 2],
    ["happy birthday", "chúc mừng sinh nhật", "🎂", 2], ["see you later", "hẹn gặp lại", "👀", 3], ["excuse me", "xin phép, cho hỏi", "🙋", 3],
    ["you're welcome", "không có gì", "😄", 3], ["nice to meet you", "rất vui được gặp bạn", "🤝", 3], ["good afternoon", "chào buổi chiều", "🌤️", 3],
    ["good evening", "chào buổi tối", "🌆", 3], ["see you tomorrow", "hẹn gặp ngày mai", "📅", 3], ["welcome", "chào mừng", "🤗", 2],
    ["congratulations", "chúc mừng", "🎉", 3], ["good luck", "chúc may mắn", "🍀", 2], ["happy new year", "chúc mừng năm mới", "🎆", 3]
  ]},
  { id: "routine", group: "phrases", en: "My day", vi: "Việc hằng ngày", icon: "⏰", color: "#7CD8A8", words: [
    ["wake up", "thức dậy", "⏰", 2], ["brush teeth", "đánh răng", "🪥", 2], ["wash face", "rửa mặt", "🧼", 2],
    ["wash hands", "rửa tay", "🙌", 2], ["go to school", "đi học", "🎒", 2], ["play games", "chơi trò chơi", "🎮", 2],
    ["watch TV", "xem ti vi", "📺", 2], ["go to bed", "đi ngủ", "🛏️", 2], ["take a bath", "đi tắm", "🛁", 3],
    ["get dressed", "mặc quần áo", "👕", 3], ["eat breakfast", "ăn sáng", "🥞", 3], ["do homework", "làm bài tập", "📝", 3],
    ["comb hair", "chải tóc", "💇", 3], ["have lunch", "ăn trưa", "🍱", 3], ["have dinner", "ăn tối", "🍽️", 3],
    ["take a nap", "ngủ trưa", "😴", 3], ["go home", "về nhà", "🏠", 2], ["tidy my room", "dọn phòng", "🧹", 3],
    ["feed the cat", "cho mèo ăn", "🐱", 3], ["walk the dog", "dắt chó đi dạo", "🐕", 3]
  ]},
  { id: "classroom", group: "phrases", en: "In class", vi: "Trong lớp học", icon: "🏫", color: "#A8B8FF", words: [
    ["stand up", "đứng lên", "🧍", 1], ["sit down", "ngồi xuống", "🪑", 1], ["listen", "lắng nghe", "👂", 1],
    ["look", "nhìn này", "👀", 1], ["open your book", "mở sách ra", "📖", 2], ["close your book", "gấp sách lại", "📕", 2],
    ["raise your hand", "giơ tay lên", "✋", 2], ["be quiet", "giữ trật tự", "🤫", 2], ["come here", "lại đây nào", "👉", 2],
    ["good job", "làm tốt lắm", "👍", 2], ["line up", "xếp hàng", "🚶", 3], ["clean up", "dọn dẹp", "🧹", 3],
    ["say it again", "nói lại nào", "🔁", 3], ["write your name", "viết tên em", "✍️", 3], ["work in pairs", "làm theo cặp", "👫", 3],
    ["don't talk", "không nói chuyện", "🤐", 3], ["may I come in?", "em vào lớp được không ạ?", "🚪", 3], ["may I go out?", "em ra ngoài được không ạ?", "🚶", 3],
    ["open the door", "mở cửa ra", "🚪", 2], ["look at the board", "nhìn lên bảng", "👀", 3]
  ]},
  { id: "play", group: "phrases", en: "Fun time", vi: "Đi chơi, vui chơi", icon: "🎈", color: "#FFC85F", words: [
    ["play football", "chơi bóng đá", "⚽", 2], ["ride a bike", "đạp xe", "🚲", 2], ["fly a kite", "thả diều", "🪁", 2],
    ["go swimming", "đi bơi", "🏊", 2], ["draw a picture", "vẽ tranh", "🖍️", 2], ["sing a song", "hát một bài", "🎤", 2],
    ["read a book", "đọc sách", "📖", 2], ["jump rope", "nhảy dây", "🪢", 3], ["play hide and seek", "chơi trốn tìm", "🙈", 3],
    ["build a sandcastle", "xây lâu đài cát", "🏰", 3], ["go to the park", "đi công viên", "🏞️", 3], ["have a picnic", "đi dã ngoại", "🧺", 3],
    ["climb a tree", "trèo cây", "🌳", 3], ["take a photo", "chụp ảnh", "📷", 3], ["play the piano", "chơi đàn piano", "🎹", 3],
    ["watch cartoons", "xem hoạt hình", "📺", 3], ["play with toys", "chơi đồ chơi", "🧸", 2], ["go camping", "đi cắm trại", "⛺", 3],
    ["make a snowman", "nặn người tuyết", "⛄", 3], ["play chess", "chơi cờ vua", "♟️", 3], ["go fishing", "đi câu cá", "🎣", 3]
  ]},
  { id: "questions", group: "phrases", en: "Questions", vi: "Hỏi và đáp", icon: "💬", color: "#7FC8F8", words: [
    ["What's your name?", "Bạn tên là gì?", "❓", 2], ["How old are you?", "Bạn bao nhiêu tuổi?", "🎂", 3], ["Where are you from?", "Bạn đến từ đâu?", "🌍", 3],
    ["What's this?", "Đây là cái gì?", "🔍", 2], ["What color is it?", "Nó màu gì?", "🎨", 3], ["How many?", "Bao nhiêu cái?", "🔢", 2],
    ["What time is it?", "Mấy giờ rồi?", "⏰", 3], ["Do you like it?", "Bạn có thích không?", "🤔", 3], ["Can I help you?", "Tớ giúp bạn nhé?", "🙋", 3],
    ["Where is it?", "Nó ở đâu?", "📍", 2], ["Who is she?", "Cô ấy là ai?", "👩", 3], ["My name is Lumi", "Tớ tên là Lumi", "🙂", 2],
    ["I'm seven", "Tớ bảy tuổi", "7️⃣", 2]
  ]},
  { id: "needs", group: "phrases", en: "How I feel", vi: "Em nói cảm giác", icon: "🙋", color: "#FFB3C7", words: [
    ["I'm hungry", "Tớ đói rồi", "🍽️", 1], ["I'm thirsty", "Tớ khát nước", "🥤", 2], ["I'm tired", "Tớ mệt quá", "😩", 2],
    ["I'm sleepy", "Tớ buồn ngủ", "😴", 2], ["I'm cold", "Tớ thấy lạnh", "🥶", 2], ["I'm hot", "Tớ thấy nóng", "🥵", 2],
    ["I'm full", "Tớ no rồi", "😋", 2], ["I feel sick", "Tớ thấy ốm", "🤒", 3], ["I need help", "Tớ cần giúp đỡ", "🆘", 3],
    ["I'm happy", "Tớ vui lắm", "😄", 1], ["I'm scared", "Tớ sợ quá", "😨", 3], ["I'm ready", "Tớ sẵn sàng rồi", "💪", 3],
    ["I don't know", "Tớ không biết", "🤷", 3], ["I like it", "Tớ thích nó", "👍", 2], ["I love you", "Tớ yêu bạn", "❤️", 1]
  ]},
  { id: "manners", group: "phrases", en: "Kind words", vi: "Lời nói hay", icon: "🙏", color: "#9CDB8A", words: [
    ["Here you are", "Của bạn đây", "🤲", 3], ["Let's eat", "Cùng ăn nào", "🍽️", 2], ["Yummy!", "Ngon quá!", "😋", 1],
    ["Can I have some water?", "Cho tớ xin ít nước", "💧", 3], ["Let's go", "Đi thôi", "🏃", 2], ["Wait for me", "Đợi tớ với", "⏳", 3],
    ["Be careful", "Cẩn thận nhé", "⚠️", 3], ["Don't worry", "Đừng lo", "😌", 3], ["Help me, please", "Giúp tớ với", "🙏", 3],
    ["Me too", "Tớ cũng vậy", "🙋", 2], ["Of course", "Tất nhiên rồi", "👌", 3], ["Let's play", "Cùng chơi nào", "🎈", 2],
    ["It's my turn", "Đến lượt tớ", "👆", 3], ["Well done", "Giỏi lắm", "🏅", 2]
  ]}
];
