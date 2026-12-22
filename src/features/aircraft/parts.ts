export type Part = { id: string; title: string; text: string; match: RegExp; explode?: [number, number, number] };

/** Prvi podudarni unos vrijedi. explode je pomak u metrima (x prema repu, y gore, z prema lijevom krilu). */
export const PARTS: Part[] = [
  { id: "cilindri", title: "Cilindri", text: "Četiri cilindra leže vodoravno, po dva sa svake strane. Hladi ih zrak koji ulazi kroz otvore u nosu.", match: /^eng_cylinder/ },
  { id: "motor", title: "Lycoming IO-360", text: "Zračno hlađeni bokser s ubrizgavanjem goriva i 200 konjskih snaga.", match: /^eng_(crankcase|starter)/ },
  { id: "paljenje", title: "Dvostruko paljenje", text: "Dva magneta i po dvije svjećice na cilindar. Ako jedan krug otkaže, drugi nastavlja raditi.", match: /^eng_ignition/, explode: [0.05, 0.72, 0] },
  { id: "usis", title: "Usis i ubrizgavanje", text: "Dovodi zrak u cilindre. Slovo I u oznaci IO-360 znači ubrizgavanje goriva.", match: /^eng_intake/, explode: [-0.05, -0.62, 0] },
  { id: "ispuh", title: "Ispuh", text: "Skuplja vruće plinove iz sva četiri cilindra i odvodi ih ispod trupa.", match: /^(eng_exhaust|ext_exhaust)/, explode: [0.1, -0.38, 0] },
  { id: "ulje", title: "Uljni sustav", text: "Ulje podmazuje motor i pomaže ga hladiti. Zato se razina provjerava prije svakog leta.", match: /^eng_oil/, explode: [0.12, -0.2, 0] },
  { id: "nosac", title: "Nosač motora", text: "Čelične cijevi prenose vuču i težinu motora na protupožarnu pregradu.", match: /^eng_mount/ },
  { id: "propeler", title: "Propeler", text: "Dva kraka pretvaraju snagu motora u vuču.", match: /^prop_/, explode: [-0.55, 0, 0] },
  { id: "pregrada", title: "Protupožarna pregrada", text: "Čelični zid između motora i kabine.", match: /^int_firewall/ },
  { id: "akumulator", title: "Akumulator", text: "Pokreće elektropokretač i napaja uređaje dok motor ne radi.", match: /^int_battery/ },
  { id: "ploca", title: "Ploča s instrumentima", text: "Brzina, visina, položaj, kurs i rad motora u jednom pogledu.", match: /^int_panel/ },
  { id: "komande", title: "Volani i pedale", text: "Volan upravlja nagibom i visinom, pedale smjerom.", match: /^int_(yokes|pedals)/ },
  { id: "kabina", title: "Kabina", text: "Prostrana kabina najveći je adut Beechcraftove Sierre.", match: /^int_(seats|floor)/ },
  { id: "gorivo", title: "Spremnici goriva", text: "Gorivo je u krilima, po jedan spremnik sa svake strane.", match: /^(int_tank|ext_fuelcap)/ },
  { id: "krilo", title: "Ramenjača i rebra", text: "Ramenjača nosi opterećenje, a rebra daju krilu oblik koji stvara uzgon.", match: /^int_(ribs|spar)/ },
  { id: "trup", title: "Okviri trupa", text: "Okviri i uzdužnice drže tanku aluminijsku oplatu u obliku.", match: /^int_(frames|stringers)/ },
  { id: "sajle", title: "Komandne sajle", text: "Prenose pokrete iz kabine do repa i krilaca.", match: /^int_cables/ },
  { id: "hidraulika", title: "Hidraulika stajnog trapa", text: "Električna pumpa stvara tlak koji uvlači i izvlači kotače.", match: /^int_hydraulics/ },
  { id: "avionika", title: "Avionika", text: "Radijski i navigacijski uređaji za vezu i vođenje leta.", match: /^int_avionics/ },
  { id: "trap", title: "Uvlačivi stajni trap", text: "Kotači se nakon polijetanja uvlače, pa avion ima manji otpor.", match: /^gear_/ },
];
export const partOf = (name: string) => PARTS.find((p) => p.match.test(name));
export const QUICK = ["motor", "cilindri", "propeler", "ploca", "kabina", "gorivo", "krilo", "trap", "sajle"];
