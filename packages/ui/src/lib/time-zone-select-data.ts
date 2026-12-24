/**
 * The country of each time zone, the short names that people type and the ids that were renamed.
 * Kept free of "use client", and of names that the browser has in every language.
 */

/**
 * Two letters are a country of ISO 3166-1, and the zones behind them are in it. One that starts with
 * "/" is in the same area as the one before. From CLDR 48 and tzdata 2026e, with today's ids.
 */
const places = `
AD Europe/Andorra AE Asia/Dubai AF Asia/Kabul AG America/Antigua AI America/Anguilla AL
Europe/Tirane AM Asia/Yerevan AO Africa/Luanda AQ Antarctica/Casey /Davis /DumontDUrville
/Mawson /McMurdo /Palmer /Rothera /Syowa /Troll /Vostok AR America/Argentina/Buenos_Aires
/Argentina/Catamarca /Argentina/Cordoba /Argentina/Jujuy /Argentina/La_Rioja
/Argentina/Mendoza /Argentina/Rio_Gallegos /Argentina/Salta /Argentina/San_Juan
/Argentina/San_Luis /Argentina/Tucuman /Argentina/Ushuaia AS Pacific/Pago_Pago AT
Europe/Vienna AU Antarctica/Macquarie Australia/Adelaide /Brisbane /Broken_Hill /Darwin
/Eucla /Hobart /Lindeman /Lord_Howe /Melbourne /Perth /Sydney AW America/Aruba AX
Europe/Mariehamn AZ Asia/Baku BA Europe/Sarajevo BB America/Barbados BD Asia/Dhaka BE
Europe/Brussels BF Africa/Ouagadougou BG Europe/Sofia BH Asia/Bahrain BI Africa/Bujumbura BJ
Africa/Porto-Novo BL America/St_Barthelemy BM Atlantic/Bermuda BN Asia/Brunei BO
America/La_Paz BQ America/Kralendijk BR America/Araguaina /Bahia /Belem /Boa_Vista
/Campo_Grande /Cuiaba /Eirunepe /Fortaleza /Maceio /Manaus /Noronha /Porto_Velho /Recife
/Rio_Branco /Santarem /Sao_Paulo BS America/Nassau BT Asia/Thimphu BW Africa/Gaborone BY
Europe/Minsk BZ America/Belize CA America/Atikokan /Blanc-Sablon /Cambridge_Bay /Creston
/Dawson /Dawson_Creek /Edmonton /Fort_Nelson /Glace_Bay /Goose_Bay /Halifax /Inuvik /Iqaluit
/Moncton /Rankin_Inlet /Regina /Resolute /St_Johns /Swift_Current /Toronto /Vancouver
/Whitehorse /Winnipeg CC Indian/Cocos CD Africa/Kinshasa /Lubumbashi CF Africa/Bangui CG
Africa/Brazzaville CH Europe/Zurich CI Africa/Abidjan CK Pacific/Rarotonga CL
America/Coyhaique /Punta_Arenas /Santiago Pacific/Easter CM Africa/Douala CN Asia/Shanghai
/Urumqi CO America/Bogota CR America/Costa_Rica CU America/Havana CV Atlantic/Cape_Verde CW
America/Curacao CX Indian/Christmas CY Asia/Famagusta /Nicosia CZ Europe/Prague DE
Europe/Berlin /Busingen DJ Africa/Djibouti DK Europe/Copenhagen DM America/Dominica DO
America/Santo_Domingo DZ Africa/Algiers EC America/Guayaquil Pacific/Galapagos EE
Europe/Tallinn EG Africa/Cairo EH Africa/El_Aaiun ER Africa/Asmara ES Africa/Ceuta
Atlantic/Canary Europe/Madrid ET Africa/Addis_Ababa FI Europe/Helsinki FJ Pacific/Fiji FK
Atlantic/Stanley FM Pacific/Chuuk /Kosrae /Pohnpei FO Atlantic/Faroe FR Europe/Paris GA
Africa/Libreville GB Europe/London GD America/Grenada GE Asia/Tbilisi GF America/Cayenne GG
Europe/Guernsey GH Africa/Accra GI Europe/Gibraltar GL America/Danmarkshavn /Nuuk
/Scoresbysund /Thule GM Africa/Banjul GN Africa/Conakry GP America/Guadeloupe GQ
Africa/Malabo GR Europe/Athens GS Atlantic/South_Georgia GT America/Guatemala GU
Pacific/Guam GW Africa/Bissau GY America/Guyana HK Asia/Hong_Kong HN America/Tegucigalpa HR
Europe/Zagreb HT America/Port-au-Prince HU Europe/Budapest ID Asia/Jakarta /Jayapura
/Makassar /Pontianak IE Europe/Dublin IL Asia/Jerusalem IM Europe/Isle_of_Man IN
Asia/Kolkata IO Indian/Chagos IQ Asia/Baghdad IR Asia/Tehran IS Atlantic/Reykjavik IT
Europe/Rome JE Europe/Jersey JM America/Jamaica JO Asia/Amman JP Asia/Tokyo KE
Africa/Nairobi KG Asia/Bishkek KH Asia/Phnom_Penh KI Pacific/Kanton /Kiritimati /Tarawa KM
Indian/Comoro KN America/St_Kitts KP Asia/Pyongyang KR Asia/Seoul KW Asia/Kuwait KY
America/Cayman KZ Asia/Almaty /Aqtau /Aqtobe /Atyrau /Oral /Qostanay /Qyzylorda LA
Asia/Vientiane LB Asia/Beirut LC America/St_Lucia LI Europe/Vaduz LK Asia/Colombo LR
Africa/Monrovia LS Africa/Maseru LT Europe/Vilnius LU Europe/Luxembourg LV Europe/Riga LY
Africa/Tripoli MA Africa/Casablanca MC Europe/Monaco MD Europe/Chisinau ME Europe/Podgorica
MF America/Marigot MG Indian/Antananarivo MH Pacific/Kwajalein /Majuro MK Europe/Skopje ML
Africa/Bamako MM Asia/Yangon MN Asia/Hovd /Ulaanbaatar MO Asia/Macau MP Pacific/Saipan MQ
America/Martinique MR Africa/Nouakchott MS America/Montserrat MT Europe/Malta MU
Indian/Mauritius MV Indian/Maldives MW Africa/Blantyre MX America/Bahia_Banderas /Cancun
/Chihuahua /Ciudad_Juarez /Hermosillo /Matamoros /Mazatlan /Merida /Mexico_City /Monterrey
/Ojinaga /Tijuana MY Asia/Kuala_Lumpur /Kuching MZ Africa/Maputo NA Africa/Windhoek NC
Pacific/Noumea NE Africa/Niamey NF Pacific/Norfolk NG Africa/Lagos NI America/Managua NL
Europe/Amsterdam NO Europe/Oslo NP Asia/Kathmandu NR Pacific/Nauru NU Pacific/Niue NZ
Pacific/Auckland /Chatham OM Asia/Muscat PA America/Panama PE America/Lima PF
Pacific/Gambier /Marquesas /Tahiti PG Pacific/Bougainville /Port_Moresby PH Asia/Manila PK
Asia/Karachi PL Europe/Warsaw PM America/Miquelon PN Pacific/Pitcairn PR America/Puerto_Rico
PS Asia/Gaza /Hebron PT Atlantic/Azores /Madeira Europe/Lisbon PW Pacific/Palau PY
America/Asuncion QA Asia/Qatar RE Indian/Reunion RO Europe/Bucharest RS Europe/Belgrade RU
Asia/Anadyr /Barnaul /Chita /Irkutsk /Kamchatka /Khandyga /Krasnoyarsk /Magadan
/Novokuznetsk /Novosibirsk /Omsk /Sakhalin /Srednekolymsk /Tomsk /Ust-Nera /Vladivostok
/Yakutsk /Yekaterinburg Europe/Astrakhan /Kaliningrad /Kirov /Moscow /Samara /Saratov
/Ulyanovsk /Volgograd RW Africa/Kigali SA Asia/Riyadh SB Pacific/Guadalcanal SC Indian/Mahe
SD Africa/Khartoum SE Europe/Stockholm SG Asia/Singapore SH Atlantic/St_Helena SI
Europe/Ljubljana SJ Arctic/Longyearbyen SK Europe/Bratislava SL Africa/Freetown SM
Europe/San_Marino SN Africa/Dakar SO Africa/Mogadishu SR America/Paramaribo SS Africa/Juba
ST Africa/Sao_Tome SV America/El_Salvador SX America/Lower_Princes SY Asia/Damascus SZ
Africa/Mbabane TC America/Grand_Turk TD Africa/Ndjamena TF Indian/Kerguelen TG Africa/Lome
TH Asia/Bangkok TJ Asia/Dushanbe TK Pacific/Fakaofo TL Asia/Dili TM Asia/Ashgabat TN
Africa/Tunis TO Pacific/Tongatapu TR Europe/Istanbul TT America/Port_of_Spain TV
Pacific/Funafuti TW Asia/Taipei TZ Africa/Dar_es_Salaam UA Europe/Kyiv /Simferopol UG
Africa/Kampala UM Pacific/Midway /Wake US America/Adak /Anchorage /Boise /Chicago /Denver
/Detroit /Indiana/Indianapolis /Indiana/Knox /Indiana/Marengo /Indiana/Petersburg
/Indiana/Tell_City /Indiana/Vevay /Indiana/Vincennes /Indiana/Winamac /Juneau
/Kentucky/Louisville /Kentucky/Monticello /Los_Angeles /Menominee /Metlakatla /New_York
/Nome /North_Dakota/Beulah /North_Dakota/Center /North_Dakota/New_Salem /Phoenix /Sitka
/Yakutat Pacific/Honolulu UY America/Montevideo UZ Asia/Samarkand /Tashkent VA
Europe/Vatican VC America/St_Vincent VE America/Caracas VG America/Tortola VI
America/St_Thomas VN Asia/Ho_Chi_Minh VU Pacific/Efate WF Pacific/Wallis WS Pacific/Apia YE
Asia/Aden YT Indian/Mayotte ZA Africa/Johannesburg ZM Africa/Lusaka ZW Africa/Harare`;

/**
 * The places that people mean first, the most wanted at the top, each with its short names. Intl has
 * those of a few countries only, and only the one of the present season.
 */
const leaders = `
America/New_York EST EDT ET
America/Los_Angeles PST PDT PT
Europe/London GMT BST
America/Chicago CST CDT CT
Asia/Kolkata IST
Europe/Berlin CET CEST MEZ MESZ
Europe/Paris CET CEST
America/Denver MST MDT MT
Asia/Tokyo JST
Australia/Sydney AEST AEDT AET
Asia/Shanghai CST
Asia/Singapore SGT
America/Sao_Paulo BRT
Asia/Dubai GST
America/Toronto EST EDT ET
Europe/Madrid CET CEST
Europe/Rome CET CEST
Europe/Amsterdam CET CEST
Asia/Hong_Kong HKT
Asia/Seoul KST
Europe/Moscow MSK
Europe/Istanbul TRT
America/Mexico_City CST
Africa/Johannesburg SAST
Africa/Lagos WAT
Africa/Nairobi EAT
Africa/Cairo EET EEST
Europe/Athens EET EEST
Europe/Helsinki EET EEST
Europe/Kyiv EET EEST
Europe/Lisbon WET WEST
Europe/Dublin GMT IST
Asia/Jerusalem IST IDT
Asia/Karachi PKT
Asia/Dhaka BST
Asia/Jakarta WIB
Asia/Makassar WITA
Asia/Jayapura WIT
Asia/Bangkok ICT
Asia/Manila PHT PST
Asia/Taipei CST
Asia/Riyadh AST
Asia/Tehran IRST
Asia/Kathmandu NPT
Asia/Yangon MMT
Africa/Maputo CAT
America/Argentina/Buenos_Aires ART
America/Bogota COT
America/Lima PET
America/Santiago CLT CLST
America/Halifax AST ADT
America/St_Johns NST NDT
America/Anchorage AKST AKDT
America/Phoenix MST
Pacific/Honolulu HST
Australia/Melbourne AEST AEDT AET
Australia/Brisbane AEST
Australia/Adelaide ACST ACDT
Australia/Darwin ACST
Australia/Perth AWST
Pacific/Auckland NZST NZDT`;

/** Large cities and countries that people look for, and that no zone is named after. */
const others = `
America/New_York NYC,Boston,Washington,Philadelphia,Miami,Atlanta
America/Los_Angeles LA,San Francisco,Seattle,San Diego,Las Vegas,Portland
America/Chicago Houston,Dallas,Austin,Minneapolis
America/Toronto Montreal,Ottawa
America/Edmonton Calgary
America/Sao_Paulo Rio de Janeiro,Brasilia
Europe/London UK,Great Britain,England,Scotland,Wales
Europe/Berlin Munich,Hamburg,Frankfurt,Cologne
Europe/Madrid Barcelona
Europe/Rome Milan,Naples
Europe/Zurich Geneva,Basel
Europe/Istanbul Ankara
Africa/Johannesburg Cape Town,Pretoria
Africa/Lagos Abuja
Asia/Dubai UAE,Abu Dhabi
Asia/Riyadh Jeddah
Asia/Jerusalem Tel Aviv
Asia/Karachi Islamabad,Lahore
Asia/Kolkata Mumbai,Delhi,Bangalore,Bengaluru,Chennai,Hyderabad
Asia/Shanghai Beijing,Shenzhen,Guangzhou
Asia/Tokyo Osaka
Asia/Ho_Chi_Minh Hanoi
Australia/Sydney Canberra
Pacific/Auckland Wellington`;

/** Ids that some browsers still list under an old name, and today's. */
const renamed = `
Africa/Asmera Africa/Asmara
America/Buenos_Aires America/Argentina/Buenos_Aires
America/Catamarca America/Argentina/Catamarca
America/Cordoba America/Argentina/Cordoba
America/Jujuy America/Argentina/Jujuy
America/Mendoza America/Argentina/Mendoza
America/Coral_Harbour America/Atikokan
America/Godthab America/Nuuk
America/Indianapolis America/Indiana/Indianapolis
America/Louisville America/Kentucky/Louisville
Asia/Calcutta Asia/Kolkata
Asia/Katmandu Asia/Kathmandu
Asia/Rangoon Asia/Yangon
Asia/Saigon Asia/Ho_Chi_Minh
Atlantic/Faeroe Atlantic/Faroe
Europe/Kiev Europe/Kyiv
Pacific/Enderbury Pacific/Kanton
Pacific/Ponape Pacific/Pohnpei
Pacific/Truk Pacific/Chuuk`;

const rowsOf = (text: string) =>
  text
    .trim()
    .split("\n")
    .map((row) => row.split(" "));

function readPlaces(): Map<string, string> {
  const countries = new Map<string, string>();
  let country = "";
  let area = "";
  for (const word of places.trim().split(/\s/)) {
    if (word.length === 2) country = word;
    else {
      if (!word.startsWith("/")) area = word.slice(0, word.indexOf("/"));
      countries.set(word.startsWith("/") ? area + word : word, country);
    }
  }
  return countries;
}

/** The country of each zone, by today's ids: "US" for "America/New_York". UTC has none. */
export const zoneCountries: ReadonlyMap<string, string> = readPlaces();

/** The short names of the leading zones, in the order in which people mean them. */
export const zoneShortNames: ReadonlyMap<string, readonly string[]> = new Map(
  rowsOf(leaders).map(([zone = "", ...names]) => [zone, names]),
);

/** Other places in a zone, by which people look for it: "Beijing" for "Asia/Shanghai". */
export const otherNames: ReadonlyMap<string, readonly string[]> = new Map(
  others
    .trim()
    .split("\n")
    .map((row) => {
      const end = row.indexOf(" ");
      return [row.slice(0, end), row.slice(end + 1).split(",")];
    }),
);

/** Today's id for an old one: "Asia/Kolkata" for "Asia/Calcutta". */
export const renamedZones: ReadonlyMap<string, string> = new Map(
  rowsOf(renamed).map(([old = "", now = ""]) => [old, now]),
);
