import { L } from './core.ts';
export const names = {
  tobias: L('Başkan Tobias', 'Mayor Tobias', 'Alcalde Tobias'), rosa: L('Fırıncı Rosa', 'Rosa the Baker', 'Rosa la panadera'),
  mirko: L('Mirko Usta', 'Master Mirko', 'Maestro Mirko'), doctor: L('Doktor Fındık', 'Doctor Hazel', 'Doctora Avellana'),
  gertrude: L('Kaz Gertrude', 'Gertrude the Goose', 'La oca Gertrude'), rudi: L('Ren geyiği Rudi', 'Rudi the Reindeer', 'El reno Rudi'),
  frigo: L('Sendikacı Frigo', 'Frigo, Union Boss', 'Frigo, el sindicalista'), narrator: L('Anlatıcı', 'Narrator', 'Narrador'),
  ada: L('Ada', 'Ada', 'Ada'), cuckoo: L('Guguk', 'Cuckoo', 'Cucú'), december: L('Bay Aralık', 'Mr. December', 'Señor Diciembre'),
  voice: L('İçeriden bir ses', 'A voice inside', 'Una voz de dentro'),
};
export const pois = {
  archive: L('Arşiv', 'Archive', 'Archivo'), workshop: L('Mirko’nun atölyesi', 'Mirko’s workshop', 'Taller de Mirko'),
  tower: L('Saat kulesi', 'Clock tower', 'Torre del reloj'), townhall: L('Belediye', 'Town hall', 'Ayuntamiento'),
  observatory: L('Gözlemevi', 'Observatory', 'Observatorio'), bakery: L('Rosa’nın fırını', 'Rosa’s bakery', 'Panadería de Rosa'),
  infirmary: L('Revir', 'Infirmary', 'Enfermería'), post: L('Postane', 'Post office', 'Correos'),
  museum: L('Oyuncak müzesi', 'Toy museum', 'Museo del juguete'), station: L('Tren garı', 'Train station', 'Estación de tren'),
  tree: L('Büyük çam', 'The great pine', 'El gran abeto'), stage: L('Sahne', 'Bandstand', 'Escenario'), pond: L('Donmuş gölet', 'Frozen pond', 'Estanque helado'),
  well: L('Dilek kuyusu', 'Wishing well', 'Pozo de los deseos'), sled: L('Kızak rampası', 'Sled ramp', 'Rampa de trineos'),
  kiln: L('Cam fırını', 'Glass furnace', 'Horno de vidrio'), mailbox: L('Posta kutusu', 'Mailbox', 'Buzón'), telescope: L('Teleskop', 'Telescope', 'Telescopio'),
  lamp: L('Fener', 'Lantern', 'Farol'), rope: L('Çan ipi', 'Bell rope', 'Cuerda de campana'), sock: L('Çorap teki', 'Single sock', 'Calcetín suelto'), item: L('Kayıp süs', 'Lost ornament', 'Adorno perdido'),
  t_clock: L('Saat mekanizması', 'Clockwork', 'Mecanismo del reloj'), t_bed: L('Ada’nın yatağı', 'Ada’s bed', 'Cama de Ada'), t_window: L('Pencere', 'Window', 'Ventana'),
  t_shelf: L('Alet rafı', 'Tool shelf', 'Estante de herramientas'), t_door: L('Kapı', 'Door', 'Puerta'), t_note: L('Duvardaki not', 'Note on the wall', 'Nota en la pared'),
  w_exit: L('Dışarı', 'Outside', 'Salida'), w_bench: L('Tezgâh', 'Workbench', 'Banco de trabajo'), w_crack: L('Zaman çatlağı', 'Crack in time', 'Grieta del tiempo'),
  w_tap: L('Damlayan musluk', 'Dripping tap', 'Grifo que gotea'), w_hatch: L('Mahzen kapağı', 'Cellar hatch', 'Trampilla del sótano'),
  c_up: L('Merdiven', 'Ladder', 'Escalera'), c_watch: L('Tuhaf cep saati', 'Peculiar pocket watch', 'Reloj de bolsillo raro'), prints: L('Taze ayak izleri', 'Fresh footprints', 'Huellas recientes'),
};
const r = (name: ReturnType<typeof L>, bio: ReturnType<typeof L>, power: ReturnType<typeof L>) => ({ name, bio, power });
export const roles: Record<string, ReturnType<typeof r>> = {
  apprentice: r(L('Saatçi çırağı', 'Clock apprentice', 'Aprendiz de relojero'), L('Her yere tam vaktinde geç kalır.', 'Always late at exactly the right time.', 'Siempre llega tarde con total puntualidad.'), L('Fener ipuçlarından bir fazlasını görür.', 'Sees one extra lantern clue.', 'Ve una pista de farol más.')),
  baker: r(L('Fırıncı', 'Baker', 'Pastelero'), L('Un alerjisi var, kimseye söylemedi.', 'Allergic to flour. Has told no one.', 'Tiene alergia a la harina. No se lo ha dicho a nadie.'), L('Kurabiye dağıtır, yakındakiler hızlanır.', 'Hands out cookies that speed up everyone nearby.', 'Reparte galletas y acelera a quien esté cerca.')),
  postie: r(L('Postacı', 'Postie', 'Cartero'), L('Müdürü bir kaz. Terfi umudu yok.', 'Reports to a goose. No hope of promotion.', 'Su jefa es una oca. Sin esperanza de ascenso.'), L('Herkesten hızlı yürür.', 'Walks faster than everyone.', 'Camina más rápido que nadie.')),
  lamplighter: r(L('Fenerci', 'Lamplighter', 'Farolero'), L('Karanlıktan korkar. Mesleği bu yüzden seçti.', 'Afraid of the dark. Hence the career.', 'Le da miedo la oscuridad. De ahí el oficio.'), L('Bir fenerde kaç simgenin doğru olduğunu görür.', 'Sees how many symbols on a lantern are right.', 'Ve cuántos símbolos de un farol son correctos.')),
  carpenter: r(L('Marangoz', 'Carpenter', 'Carpintero'), L('Yaptığı sandalyeler oturulmamak üzere tasarlandı.', 'Builds chairs that were not meant for sitting.', 'Hace sillas que no son para sentarse.'), L('Çektiği ip daha uzun süre aşağıda kalır.', 'Ropes stay down longer after a pull.', 'La cuerda que tira aguanta más tiempo abajo.')),
  bellringer: r(L('Çancı', 'Bell ringer', 'Campanero'), L('Efendim? Ne? Bir daha söyle?', 'Pardon? What? Say again?', '¿Perdón? ¿Qué? ¿Cómo dices?'), L('Çan çalar, yakındaki kardan adamlar sersemler.', 'Rings a bell that stuns nearby snowmen.', 'Toca la campana y aturde a los muñecos de nieve cercanos.')),
  sledder: r(L('Kızakçı', 'Sledder', 'Corredor de trineo'), L('Fren diye bir şey duymuş ama inanmıyor.', 'Has heard of brakes. Does not believe in them.', 'Ha oído hablar de los frenos, pero no cree en ellos.'), L('İleri doğru kayar.', 'Slides forward in a dash.', 'Se desliza hacia delante.')),
  toymaker: r(L('Oyuncakçı', 'Toymaker', 'Juguetero'), L('Penguenlerinden biri ona kira ödüyor.', 'One of the toy penguins pays rent.', 'Uno de sus pingüinos le paga alquiler.'), L('Aynı anda iki süs taşır.', 'Carries two ornaments at once.', 'Lleva dos adornos a la vez.')),
  healer: r(L('Şifacı', 'Healer', 'Curandero'), L('Her derde sıcak çikolata yazar. Kırık dahil.', 'Prescribes hot chocolate for everything, fractures included.', 'Receta chocolate caliente para todo, fracturas incluidas.'), L('Sıcak çikolata verir, yakındakiler kartopundan etkilenmez.', 'Shares hot chocolate; nearby friends shrug off snowballs.', 'Da chocolate caliente: a los cercanos no les afectan las bolas de nieve.')),
  mapper: r(L('Haritacı', 'Mapmaker', 'Cartógrafo'), L('Tuvaleti bulamadığı için bu mesleğe başladı.', 'Started the job after failing to find the toilet.', 'Empezó en esto porque no encontraba el baño.'), L('Kayıp süslerin yerini herkese gösterir.', 'Shows everyone where lost ornaments are.', 'Muestra a todos dónde están los adornos perdidos.')),
  musician: r(L('Müzisyen', 'Musician', 'Músico'), L('Tek şarkı biliyor. Onu da yanlış biliyor.', 'Knows one song. Knows it wrong.', 'Se sabe una canción. Y se la sabe mal.'), L('Yakındaki herkesi, kardan adamlar dahil, dans ettirir.', 'Makes everyone nearby dance, snowmen included.', 'Hace bailar a todos los cercanos, muñecos de nieve incluidos.')),
  tailor: r(L('Terzi', 'Tailor', 'Sastre'), L('Üç kollu kazak onun hatası değil, vizyonu.', 'The three-armed jumper was not a mistake. It was vision.', 'El jersey de tres mangas no fue un error: fue visión.'), L('Yakındakilerin kafasına saçma şapkalar koyar.', 'Puts ridiculous hats on everyone nearby.', 'Pone sombreros ridículos a quien esté cerca.')),
  glazier: r(L('Camcı', 'Glassblower', 'Vidriero'), L('“Ben kırmadım” cümlesini üç dilde söyler.', 'Can say “it was already broken” in three languages.', 'Sabe decir «ya estaba roto» en tres idiomas.'), L('Kartopları kocaman olur.', 'Throws enormous snowballs.', 'Sus bolas de nieve son enormes.')),
  astronomer: r(L('Gökbilimci', 'Stargazer', 'Astrónomo'), L('Bu gece yıldızları saydı: çok.', 'Counted the stars tonight. Result: many.', 'Esta noche ha contado las estrellas: muchas.'), L('Çam bulmacasında bir kuralı fazladan görür.', 'Sees one extra rule in the pine puzzle.', 'Ve una regla más en el acertijo del abeto.')),
  archivist: r(L('Arşivci', 'Archivist', 'Archivero'), L('1974’ten beri aynı fişi arıyor.', 'Has been looking for the same receipt since 1974.', 'Busca el mismo recibo desde 1974.'), L('Hangi ipucunun kimde olduğunu bilir.', 'Knows who holds which clue.', 'Sabe quién tiene cada pista.')),
};
