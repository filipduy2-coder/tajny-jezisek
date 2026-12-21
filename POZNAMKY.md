# Poznámky – Tajný Ježíšek 2026

## Použitý AI model
Claude Sonnet 5.5 (Anthropic)

## První prompt
> Tajný Ježíšek – vánoční aplikace s AI
> Výstup: Funkční a vizuálně dotažená jednostránková aplikace pro losování vánočních dárků (`index.html`, případně `style.css` a `script.js`) a krátký soubor `POZNAMKY.md`.
> Cílem je vytvořit pomocí libovolného AI nástroje co nejhezčí a plně funkční web podle jednotného funkčního zadání. Vzhled stránky je zcela na vás – důležité je, aby výsledná aplikace běžela lokálně přímo z disku, byla celá v češtině a splňovala všechny body níže.
>
> Co má aplikace umět: hlavička s názvem akce a živým odpočtem do 24. 12. 2026 v 18:00; správa účastníků (přidat, odebrat, localStorage); výjimky (zakázané dvojice, mazání, localStorage); losování bez sebe sama a zakázaných osob, každý právě jednou; bezpečné odhalení po jednom účastníkovi na dárkové kartičce s kopírováním vzkazu a skrytím výsledku; sekce s pravidly (2–3 odstavce); patička s autorem, rokem 2026, názvem AI nástroje a počtem promptů.
>
> Git: `git init`, commit první funkční verze včetně `POZNAMKY.md`, tag `v1`; kontrola přes `git status` a `git tag`.

## Druhý prompt
> Sníh bude sněhová vločka podle obrázku; pozadí stejné jako druhý obrázek; JS a CSS v samostatných souborech; když sníh dopadne na zem, vytvoří loužičku, která se zvětšuje, a při příliš dlouhém sněžení zakryje zem, takže ho musí odklidit buldozer.

## Třetí prompt
> Méně vloček a jiné pozadí (původní se nelíbilo).

## Čtvrtý prompt
> Když jen pohnu myší nad sněhem (bez kliknutí), sníh se rozvíří a uhýbá pryč, jako by se ho myš nedotýkala.

## Pátý prompt
> Rozvíření sněhu myší sníh rozmnožuje, oprav to.

## Šestý prompt
> Snížit výšku rozlétávajícího se sněhu, nastavit maximální výšku závěje a průhlednost sněhu 0,8.

## Sedmý prompt
> Světlý režim: Měsíc se pohybuje na západ, pak na východě vyjde slunce; po zmizení Měsíce se objeví slunce a na chvíli je vidět obojí.

## Počet promptů
7

## Poznámky k řešení
- Soubory: `index.html`, `style.css`, `script.js` (aplikace), `snih.js` (sněžení a buldozer), `rezim.js` (světlý/tmavý režim), `nebe-*.svg`, `krajina-*.svg`. Žádné externí knihovny, funguje offline z disku.
- Losování používá zpětné prohledávání s náhodným pořadím, takže vždy najde platné řešení, pokud existuje.
- Výsledky se ukládají do `localStorage`; při změně účastníků nebo výjimek se losování automaticky zruší.

## Opravení chyby
> Opravu je dělané ručně
>
> - Změna minimálního počtu účastníka ze 2 na 3.
