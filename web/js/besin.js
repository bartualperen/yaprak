// Yaygın yiyecekler: ad | porsiyon | kcal | protein | karbonhidrat | yağ. Değerler yaklaşıktır, tarife göre değişir.
const T=`Beyaz ekmek|1 dilim, 25 g|66|2|13|1
Tam buğday ekmeği|1 dilim, 25 g|62|3|11|1
Simit|1 adet, 120 g|330|11|60|6
Poğaça, peynirli|1 adet, 80 g|280|7|30|15
Açma|1 adet, 90 g|330|7|42|15
Su böreği|1 dilim, 150 g|400|15|38|21
Sigara böreği|1 adet, 40 g|120|4|10|7
Gözleme, peynirli|1 adet, 200 g|480|18|55|20
Lahmacun|1 adet, 130 g|270|12|34|10
Pide, kıymalı|1 adet, 300 g|750|34|85|30
Pide, kaşarlı|1 adet, 300 g|790|33|86|34
Pizza|1 dilim, 110 g|290|12|34|12
Tost, kaşarlı|1 adet, 130 g|370|16|34|19
Yumurta, haşlanmış|1 adet, 50 g|78|6|1|5
Yumurta, sahanda|1 adet|110|6|1|9
Omlet|2 yumurta|210|13|2|17
Menemen|1 porsiyon, 200 g|220|11|9|16
Beyaz peynir|1 dilim, 30 g|80|5|1|6
Kaşar peyniri|1 dilim, 30 g|110|7|1|9
Lor peyniri|100 g|100|13|4|4
Zeytin|5 adet, 20 g|35|0|1|3
Bal|1 tatlı kaşığı, 10 g|30|0|8|0
Reçel|1 tatlı kaşığı, 10 g|26|0|6|0
Tereyağı|1 tatlı kaşığı, 5 g|36|0|0|4
Fıstık ezmesi|1 yemek kaşığı, 16 g|95|4|3|8
Tahin pekmez|1 yemek kaşığı, 20 g|85|2|10|4
Yulaf ezmesi|40 g|150|5|27|3
Müsli|50 g|190|5|33|4
Mercimek çorbası|1 kase, 250 ml|170|9|25|4
Ezogelin çorbası|1 kase, 250 ml|160|7|26|3
Tarhana çorbası|1 kase, 250 ml|140|5|22|4
Yayla çorbası|1 kase, 250 ml|150|6|18|6
Tavuk suyu çorba|1 kase, 250 ml|110|8|11|4
İşkembe çorbası|1 kase, 250 ml|180|14|8|10
Pirinç pilavı|1 porsiyon, 150 g|230|4|42|5
Bulgur pilavı|1 porsiyon, 150 g|180|5|32|4
Makarna, sade|1 porsiyon, 200 g|310|11|60|3
Makarna, soslu|1 porsiyon, 250 g|400|14|68|9
Mantı|1 porsiyon, 250 g|480|22|58|18
Tavuk göğsü, ızgara|150 g|250|46|0|6
Tavuk but, fırın|150 g|310|36|0|18
Tavuk şiş|1 porsiyon, 180 g|300|42|2|14
Tavuk döner|1 porsiyon, 120 g|230|28|3|12
Et döner|1 porsiyon, 120 g|320|26|3|23
Dürüm, tavuk döner|1 adet, 250 g|520|32|52|20
Dürüm, et döner|1 adet, 250 g|600|30|52|30
İskender|1 porsiyon, 400 g|850|45|55|50
Adana kebap|1 porsiyon, 180 g|480|30|3|39
Izgara köfte|5 adet, 150 g|360|29|9|23
Çiğ köfte, etsiz|1 porsiyon, 150 g|270|7|46|7
Biftek, ızgara|150 g|330|40|0|18
Kuşbaşı et sote|1 porsiyon, 200 g|350|33|6|22
Kavurma|100 g|320|25|0|25
Somon, ızgara|150 g|310|34|0|19
Levrek, ızgara|150 g|190|35|0|5
Hamsi, kızarmış|1 porsiyon, 150 g|350|28|12|21
Ton balığı, süzülmüş|1 kutu, 100 g|130|26|0|2
Kuru fasulye|1 porsiyon, 250 g|290|15|42|8
Nohut yemeği|1 porsiyon, 250 g|310|14|45|9
Yeşil mercimek yemeği|1 porsiyon, 250 g|260|14|38|6
Barbunya pilaki|1 porsiyon, 200 g|230|10|32|8
Zeytinyağlı taze fasulye|1 porsiyon, 200 g|140|3|14|9
İmam bayıldı|1 porsiyon, 250 g|240|4|20|17
Karnıyarık|1 porsiyon, 250 g|330|14|18|23
Musakka|1 porsiyon, 250 g|320|14|18|21
Zeytinyağlı sarma|5 adet, 125 g|210|3|28|10
Etli dolma|1 porsiyon, 250 g|310|14|32|14
Ispanak yemeği|1 porsiyon, 200 g|140|6|12|8
Kısır|1 porsiyon, 150 g|230|5|35|8
Patates püresi|1 porsiyon, 200 g|210|4|32|8
Patates kızartması|1 porsiyon, 120 g|370|4|48|18
Çoban salata|1 porsiyon, 200 g|110|2|10|7
Yeşil salata|1 porsiyon, 150 g|60|2|6|4
Mevsim salata, yağsız|1 porsiyon, 150 g|35|2|7|0
Humus|100 g|180|7|16|10
Cacık|1 kase, 200 g|90|5|8|4
Yoğurt, tam yağlı|1 kase, 200 g|125|7|9|7
Yoğurt, yarım yağlı|1 kase, 200 g|95|8|10|3
Süzme yoğurt|100 g|100|8|5|5
Ayran|1 bardak, 200 ml|75|4|5|4
Süt, tam yağlı|1 bardak, 200 ml|125|7|10|7
Süt, yarım yağlı|1 bardak, 200 ml|92|7|10|3
Kefir|1 bardak, 200 ml|110|7|9|5
Hamburger|1 adet, 220 g|540|27|42|29
Cheeseburger|1 adet, 240 g|610|32|43|34
Tavuk burger|1 adet, 200 g|500|25|48|23
Nugget|6 adet, 100 g|290|15|18|18
Sosisli sandviç|1 adet, 150 g|380|14|33|21
Sucuk|5 dilim, 40 g|170|8|1|15
Kokoreç, yarım|1 adet, 200 g|540|26|46|28
Midye dolma|5 adet, 100 g|180|7|24|6
Kumpir|1 adet, 450 g|650|18|85|27
Elma|1 adet, 180 g|95|0|25|0
Muz|1 adet, 120 g|107|1|27|0
Portakal|1 adet, 150 g|70|1|18|0
Mandalina|1 adet, 90 g|48|1|12|0
Üzüm|1 kase, 150 g|104|1|27|0
Karpuz|1 dilim, 300 g|90|2|23|0
Kavun|1 dilim, 250 g|85|2|20|0
Çilek|1 kase, 150 g|48|1|12|0
Kiraz|1 kase, 150 g|95|2|24|0
Şeftali|1 adet, 150 g|59|1|14|0
Armut|1 adet, 180 g|103|1|27|0
Kivi|1 adet, 75 g|46|1|11|0
Nar|1 kase, 150 g|125|3|28|2
Avokado|Yarım, 100 g|160|2|9|15
Hurma|3 adet, 24 g|67|0|18|0
Kuru incir|2 adet, 40 g|100|1|26|0
Kuru kayısı|5 adet, 35 g|84|1|22|0
Domates|1 adet, 120 g|22|1|5|0
Salatalık|1 adet, 120 g|18|1|4|0
Havuç|1 adet, 60 g|25|1|6|0
Patates, haşlanmış|1 adet, 150 g|130|3|30|0
Mısır, haşlanmış|1 adet, 150 g|145|5|31|2
Ceviz|3 adet, 15 g|98|2|2|10
Badem|15 adet, 18 g|104|4|4|9
Fındık|20 adet, 20 g|126|3|3|12
Antep fıstığı|30 g|168|6|8|14
Ay çekirdeği|30 g|175|6|6|15
Leblebi|30 g|110|6|18|2
Cips|1 küçük paket, 40 g|215|3|21|13
Patlamış mısır|1 kase, 25 g|110|3|16|4
Çikolata, sütlü|25 g|135|2|15|8
Bisküvi|4 adet, 30 g|145|2|21|6
Gofret|1 adet, 40 g|210|2|25|11
Kek|1 dilim, 70 g|270|4|35|13
Baklava|2 dilim, 80 g|340|5|40|18
Künefe|1 porsiyon, 200 g|640|13|75|33
Sütlaç|1 kase, 200 g|260|7|45|6
Kazandibi|1 porsiyon, 150 g|240|6|41|6
Lokum|2 adet, 30 g|100|0|25|0
Helva, tahin|30 g|155|4|14|10
Dondurma|2 top, 100 g|200|4|24|10
Çay, şekersiz|1 bardak|2|0|0|0
Çay, 2 şekerli|1 bardak|42|0|10|0
Türk kahvesi, sade|1 fincan|5|0|1|0
Türk kahvesi, orta|1 fincan|25|0|6|0
Filtre kahve|1 bardak, 240 ml|3|0|0|0
Latte|1 orta boy, 350 ml|190|12|18|7
Kola|1 kutu, 330 ml|139|0|35|0
Kola, şekersiz|1 kutu, 330 ml|1|0|0|0
Meyve suyu|1 bardak, 200 ml|96|1|23|0
Portakal suyu, taze|1 bardak, 200 ml|90|1|21|0
Enerji içeceği|1 kutu, 250 ml|115|0|28|0
Bira|1 kutu, 500 ml|215|2|18|0
Şalgam|1 bardak, 200 ml|20|1|4|0
Soda, sade|1 şişe|0|0|0|0
Whey protein|1 ölçek, 30 g|120|24|3|2
Protein bar|1 adet, 60 g|210|20|22|7
Zeytinyağı|1 yemek kaşığı, 10 g|88|0|0|10
Mayonez|1 yemek kaşığı, 15 g|100|0|0|11
Ketçap|1 yemek kaşığı, 15 g|15|0|4|0
Şeker|1 küp, 4 g|16|0|4|0`;
export const FOODS=T.split('\n').map(l=>{const[n,q,k,p,c,f]=l.split('|');return{n,q,k:+k,p:+p,c:+c,f:+f}});
// Etkinlik: ad, simge, MET (kg başına saatlik kcal)
export const SPOR=[['Yürüyüş','footprints',3.5],['Koşu','timer',9],['Bisiklet','bike',7],['Ağırlık','dumbbell',5],['Yüzme','waves',7],['Futbol','goal',8],['Basketbol','circle',7],['Tenis','activity',7],['Yoga','flower-2',2.8],['Pilates','stretch-horizontal',3],['Evde egzersiz','house',5.5],['İp atlama','activity',11],['Dans','music',5.5],['Doğa yürüyüşü','mountain',6],['Diğer','activity',5]];
