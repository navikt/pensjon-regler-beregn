import {
    ArcNodeElement,
    BeregningNodeElement,
    CellElement,
    DataElement,
    ElementType,
    FormelNodeElement,
    GuiModel,
    LogResponse,
    NodeElement,
    Orientation,
    PopoverType,
    Position,
    TabElement,
    TableElement,
    TabListElement
} from "@pensjon/domain";

/*
 * Mockdata for lokal utvikling uten BFF/backend (VITE_MOCK_BEREGN=true, `pnpm dev:mock`).
 * Logg-ID «feil» gir en beregning som feiler, slik at feilvisningen kan testes.
 */

export const isMockMode = import.meta.env.VITE_MOCK_BEREGN === "true";

export const mockDelay = <T>(value: T, ms = 450): Promise<T> =>
    new Promise((resolve) => setTimeout(() => resolve(value), ms));

const header = (data: string, tooltip?: string): CellElement => ({
    type: ElementType.TABLE, header: true, popoverType: PopoverType.NONE, data, tooltip
});

const cell = (data: string, extra: Partial<CellElement> = {}): CellElement => ({
    type: ElementType.TABLE, header: false, popoverType: PopoverType.NONE, data, ...extra
});

const table = (name: string, rows: CellElement[][], orientation = Orientation.HORIZONTAL): TableElement => ({
    type: ElementType.TABLE, name, orientation, cells: rows
});

const keyValueTable = (name: string, rows: [string, string | CellElement][]): TableElement =>
    table(name, rows.map(([key, value]) => [header(key), typeof value === "string" ? cell(value) : value]), Orientation.VERTICAL);

const tab = (name: string, data: DataElement[]): TabElement => ({
    type: ElementType.TAB, name, data: data as TableElement[]
});

const tabList = (name: string, position: Position, tabs: TabElement[]): TabListElement => ({
    type: ElementType.TABLIST, name, position, data: tabs
});

const formel = (name: string, notasjon: string, innhold: string, result: string, children: FormelNodeElement[] = []): FormelNodeElement => ({
    type: ElementType.FORMELNODE, name, used: true, notasjon, innhold, result, children
});

const formelCell = (data: string, tree: FormelNodeElement): CellElement =>
    cell(data, {popoverType: PopoverType.FORMEL, popoverContent: [tree]});

const faktumCell = (data: string, details: TableElement): CellElement =>
    cell(data, {popoverType: PopoverType.FAKTUM, popoverContent: [details as unknown as NodeElement]});

const descriptionCell = (data: string, rows: [string, string][]): CellElement =>
    cell(data, {popoverType: PopoverType.DESCRIPTION, popoverContent: [keyValueTable("", rows) as unknown as NodeElement]});

/** Tabell uten rader, slik pensjon-regler sender «Ingen …»-tabeller. */
const empty = (name: string): TableElement => table(name, []);

const G = "136549";

// Tallene henger sammen: G = 136549, SPT = 4.78, 10 poengår før 1992 og 30 etter 1991, full trygdetid.
const tpFormel = formel("TP_etter_bruttoPerAr", "tp * 1 / 1", "279031.05 * 1 / 1", "279031.05", [
    formel("tp", "(tp_f92 + tp_e91)", "(73429.22 + 205601.83)", "279031.05", [
        formel("tp_f92", "0.45 * G * SPT * PÅ_F92 / 40", `0.45 * ${G} * 4.78 * 10 / 40`, "73429.22"),
        formel("tp_e91", "0.42 * G * SPT * PÅ_E91 / 40", `0.42 * ${G} * 4.78 * 30 / 40`, "205601.83"),
    ]),
]);

const ptFormel = formel("PT_etter_bruttoPerAr", "pt * 1 / 1", "-142482.05 * 1 / 1", "-142482.05", [
    formel("pt", "mpn_sats * G * TT_anv / 40 - tp", `1.0 * ${G} * 40 / 40 - 279031.05`, "-142482.05"),
]);

const gpBeskrivelse: [string, string][] = [
    ["pSats_gp", "0.9"],
    ["satsType", "ORDINAER"],
    ["ektefelleInntektOver2G", "false"],
    ["anvendtTrygdetid", "40"],
];

const ytelseskomponenter = (name: string) => table(name, [
    [header("ytelsekomponentType"), header("brutto"), header("netto"), header("bruttoPerAr"), header("formelKode")],
    [descriptionCell("GP", gpBeskrivelse), cell("10241"), cell("10241"), cell("122894.1"), cell("BasGP1")],
    [descriptionCell("TP", [["spt", "4.78"], ["pa_f92", "10"], ["pa_e91", "30"]]), cell("23253"), cell("23253"), formelCell("279031.05", tpFormel), cell("BasTP1")],
    [descriptionCell("PT", [["minstepensjonsnivaSats", "1.0"], ["benyttetSivilstand", "GIFT"]]), cell("0"), cell("0"), formelCell("-142482.05", ptFormel), cell("BasPenT3")],
    [cell(""), cell(" - "), cell(" - "), cell("401925.15"), cell("")],
]);

const kravhode = keyValueTable("Kravhode", [
    ["afpOrdning", " - "],
    ["kravVelgType", "FORSTEG_BH"],
    ["sakType", "ALDER"],
    ["regelverkTypeEnum", "N_REG_G_OPPTJ"],
    ["boddEllerArbeidetIUtlandet", "false"],
    ["uttaksgradListe", "1"],
]);

const persongrunnlag = keyValueTable("Persongrunnlag", [
    ["penPerson", "22948167"],
    ["fodselsdato", "1953-08-14"],
    ["sisteGyldigeOpptjeningsAr", "2024"],
    ["statsborgerskap", "NOR"],
    ["flyktning", "false"],
    ["antallAndreBarn", "0"],
    ["dodsdato", " - "],
    ["utenlandsopphold", cell("false", {tooltip: "Hentet fra Folkeregisteret"})],
]);

const opptjeningsgrunnlag = table("Opptjeningsgrunnlag", [
    [header("ar"), header("opptjeningType"), header("pi"), header("pp"), header("bruk"), header("grunnlagKilde")],
    ...Array.from({length: 40}, (_, i) => {
        const ar = 1982 + i;
        return [cell(String(ar)), cell("PPI"), cell(String(Math.round(160_000 + i * 18_250))), cell(ar < 1992 ? "4.12" : "4.95"), cell("true"), cell("POPP")];
    }),
]);

const trygdetid = keyValueTable("Folketrygd", [
    ["regelverkType", "N_REG_G_OPPTJ"],
    ["tt", "40"],
    ["anvendtFlyktningFaktum", faktumCell("'Anvendt flyktning' (IKKE_RELEVANT)", keyValueTable("", [
        ["faktumNavn", "Anvendt flyktning"],
        ["verdi", "IKKE_RELEVANT"],
        ["kilde", "PersonenErFlyktningRS.AnvendtFlyktning_ikkeRelevant"],
    ]))],
    ["virkFom", "2026-01-01"],
    ["tt_fa_mnd", "612"],
    ["tt_fa", "år: 51 mnd: 0 dager: 0"],
    ["ftt", "0"],
]);

const soker = tabList("SOKER", Position.SIDE, [
    tab("Oversikt", [persongrunnlag]),
    tab("Opptjeningsgrunnlag", [opptjeningsgrunnlag]),
    tab("Boperioder", [table("Boperioder", [
        [header("fom"), header("tom"), header("land"), header("ikkeProRata"), header("grunnlagKilde")],
        [cell("1969-08-14"), cell(" - "), cell("NOR"), cell("false"), cell("PDL")],
    ])]),
    tab("Trygdetid", [trygdetid, table("Merknader", [
        [header("flettetTekst")],
        [cell("Faktisk trygdetid er regnet fra 16 års dato 1969-09-01 til stønadstilfellets inntreden 2020-08-31.")],
        [cell("Full trygdetid er 40 år.")],
    ]), empty("Ingen EØS Trygdetid")]),
    tab("Uføre", [empty("Ingen Uføregrunnlag"), empty("Ingen Uførehistorikk")]),
]);

const arc = (name: string, used: boolean, children: ArcNodeElement[] = []): ArcNodeElement => ({
    type: ElementType.ARCNODE, name, used, children
});

const regelflyt = arc("FørsteUttakAlderspensjon2011EksportFlyt", true, [
    arc("BestemEksportberegningFlyt", true, [arc("AvklarEksportrettRS", true), arc("PersonenErFlyktningRS", true)]),
    arc("FastsettTrygdetidFlyt", true, [arc("TrygdetidNorgeRS", true), arc("TrygdetidEOSRS", false)]),
    arc("BeregnAlderspensjon2011Flyt", true, [arc("BeregnGrunnpensjonRS", true), arc("BeregnTilleggspensjonRS", true), arc("BeregnPensjonstilleggRS", true)]),
    arc("GjenlevenderettFlyt", false),
]);

export const mockRequestData: DataElement[] = [
    tabList("Request", Position.TOP, [
        tab("Request", [
            keyValueTable("", [["virkFom", "2026-12-01"], ["virkTom", " - "], ["forsteVirk", "2026-12-01"]]),
            kravhode,
            keyValueTable("Uttaksgrader", [["fomDato", "2026-12-01"], ["tomDato", " - "], ["uttaksgrad", "100"]]),
            empty("Ingen InfoPavirkendeYtelse"),
        ]),
        tab("SOKER", [soker]),
        tab("EKTEF", [keyValueTable("Persongrunnlag", [["penPerson", "-2"], ["fodselsdato", "1955-02-03"], ["grunnlagsrolle", "EKTEF"]])]),
        tab("Regelflyt", [regelflyt]),
    ]),
];

const beregningNode = (name: string, used: boolean, data: DataElement[], children: BeregningNodeElement[] = []): BeregningNodeElement => ({
    type: ElementType.BEREGNINGNODE, name, used, children, data: data as TabElement[]
});

const beregningKap19 = beregningNode("BER FOLKETRYGD", true, [
    tabList("", Position.TOP, [tab("Aldersberegning Kap 19", [
        keyValueTable("", [
            ["forholdstall", "0.709"],
            ["grunnbelop", G],
            ["tt_anv", "40"],
            ["resultatType", "AP2011"],
            ["beregningGjelderType", " - "],
            ["beregningsMetode", "FOLKETRYGD"],
            ["beregningType", "BER"],
        ]),
        ytelseskomponenter("Basispensjon"),
        empty("Ingen Restpensjon"),
        empty("Ingen Basispensjon Uten GJR"),
    ])]),
], [
    beregningNode("AP-BER-FOLKETRYGD", true, [tabList("", Position.TOP, [
        tab("Beregning", [
            keyValueTable("", [["resultatType", "AP"], ["beregningType", "BER"], ["beregningsMetode", "FOLKETRYGD"], ["virkFom", "2026-12-01"]]),
            ytelseskomponenter("Ytelseskomponenter"),
        ]),
        tab("Sluttpoengtall", [
            keyValueTable("SPT", [["pt", "4.78"], ["poengTillegg", "0.0"]]),
            keyValueTable("Poengrekke SPT", [["pa", "40"], ["pa_f92", "10"], ["pa_e91", "30"], ["startar", "1982"], ["sluttar", "2024"]]),
        ]),
        tab("Trygdetid", [trygdetid]),
    ])]),
    beregningNode("AP-BER-EOS", false, []),
]);

export const mockResponseData: DataElement[] = [
    tabList("", Position.TOP, [
        tab("Beregningsresultat 2011 Resultat", [tabList("", Position.TOP, [
            tab("AP 2011", [
                keyValueTable("", [["virkFom", "2026-12-01"], ["virkTom", " - "], ["uttaksgrad", "100"], ["epsMottarPensjon", "true"]]),
                table("Pensjon Under Utbetaling", [
                    [header("ytelsekomponentType"), header("brutto"), header("netto"), header("bruttoPerAr"), header("formelKode")],
                    [descriptionCell("GP", gpBeskrivelse), cell("7261"), cell("7261"), cell("87131.9"), cell("ApGP1")],
                    [descriptionCell("TP", [["forholdstall", "0.709"]]), cell("16486"), cell("16486"), formelCell("197833.01", formel("TP_AP2011", "tp * forholdstall", "279031.05 * 0.709", "197833.01")), cell("ApTP1")],
                    [cell(""), cell("23747"), cell("23747"), cell("284964.91"), cell("")],
                ]),
                empty("Ingen Pensjon Under Utbetaling Uten GJR"),
                empty("Ingen Merknader"),
            ]),
            tab("Beregning Kap 19", [beregningKap19]),
            tab("Beregningsinformasjon Kap 19", [
                keyValueTable("Beregningsinformasjon", [["penPerson", "22948167"], ["ektefelleMottarPensjon", "true"], ["rettPaGjenlevenderett", "false"]]),
                keyValueTable("SPT", [["pt", "4.78"], ["poengTillegg", "0.0"]]),
            ]),
            tab("Beregningsinformasjon avdød", [empty("Ingen Beregningsinformasjon"), empty("Ingen SPT")]),
        ])]),
        tab("Kontrollpunkt", [empty("Ingen Merknader Kontrollpunkt")]),
        tab("Toggles", [keyValueTable("", [["eksportberegning2026", "true"], ["nyGjenlevenderett", "false"]])]),
    ]),
];

export const mockSatsTabeller: string[] = ["PROD_20260904", "PROD_20260501", "PROD_20250501", "TEST_G_150000"];

interface RealFixture {
    service: string;
    virk: string;
    load: () => Promise<{ default: unknown }>;
}

/** Logg-ID-er som gir ekte GuiModel-svar fra pensjon-regler (lastes dynamisk, så de ikke havner i hovedbundelen). */
export const REAL_FIXTURES: Record<string, RealFixture> = {
    trygdetid: {
        service: "FastsettTrygdetid",
        virk: "2027-01-01",
        load: () => import("./mock/fastsettTrygdetid.json"),
    },
    revurdering: {
        service: "RevurderingAlderspensjon2011",
        virk: "2026-05-01",
        load: () => import("./mock/revurderingAlderspensjon2011.json"),
    },
};

const lowerFirst = (value: string) => value.charAt(0).toLowerCase() + value.slice(1);

const mockLogMetadata = (id: string) => {
    const fixture = REAL_FIXTURES[id];
    if (fixture) {
        return {
            className: `no.nav.pensjon.regler.domain.api.request.${fixture.service}Request`,
            endpoint: `/api/${lowerFirst(fixture.service)}`,
            personer: [{rolle: "SOKER", id: 6850113}, {rolle: "EKTEF", id: -2}],
            saksId: "25106433",
            virk: fixture.virk,
            satsTabell: "PROD_20260904",
        };
    }
    return {
        className: id === "feil"
            ? "no.nav.pensjon.regler.domain.api.request.RevurderingAlderspensjon2016Request"
            : "no.nav.pensjon.regler.domain.api.request.FørsteUttakAlderspensjon2011Request",
        endpoint: id === "feil" ? "/api/revurderingAlderspensjon2016" : "/api/førsteUttakAlderspensjon2011",
        personer: [{rolle: "SOKER", id: 22948167}, {rolle: "EKTEF", id: -2}],
        saksId: "25106433",
        virk: "2026-12-01",
        satsTabell: "PROD_20260904",
    };
};

export const mockLogResponse = (id: string): LogResponse => ({
    id,
    correlation_id: "mock-correlation-1",
    environment: "pensjon-regler-q2",
    cluster: "dev-gcp",
    created_at: "2025-03-28T09:14:22.512Z",
    type: "I",
    transaction_id: "mock-transaction-1",
    json: JSON.stringify({mock: true, id}),
    metadata: JSON.stringify({...mockLogMetadata(id), cluster: "dev-gcp"}),
});

const realGuiModel = async (fixture: RealFixture, className: string, sats: string): Promise<GuiModel> => {
    const real = (await fixture.load()).default as GuiModel;
    return {...real, metadata: {...real.metadata, className, bruktSats: sats || real.metadata.bruktSats}};
};

export const mockGuiModelAsync = (id: string, className: string, environment: string, sats: string): Promise<GuiModel> =>
    REAL_FIXTURES[id]
        ? realGuiModel(REAL_FIXTURES[id], className, sats)
        : Promise.resolve(mockGuiModel(id, className, environment, sats));

const mockGuiModel = (id: string, className: string, environment: string, sats: string): GuiModel => {
    const service = (className.split(".").pop() ?? "").replace(/Request$/, "");
    const satstabell = sats || "PROD_20260904";
    const debugLog = [
        `[RUN] SERVICE: ${service}Service`,
        `[   ] VERSJON: 2026.12.17-09.46-ec714c6@sha256 (${environment})`,
        `[   ] SATSTABELL: ${satstabell}`,
        `[FUN] ${service}Service`,
        "[FUN] finnEktefelle(...)",
        "[FUN] finnEktefelle(...)",
        `<${service}EksportFlyt>`,
        `  [SATS] forholdstallVed67m fra ${satstabell} for årskull 1953, alder 67 og måned 0 = 1.055`,
        `  [SATS] forholdstallVedVirk fra ${satstabell} for årskull 1953, alder 73 og måned 4 = 0.709`,
        "  [   ]    ftVed67m var NaN blir 1.055",
        "  [   ]    ftVedVirk var NaN blir 0.709",
        "  [   ]    type var INGEN blir SATS",
        `  [SATS] delingstallVed67m fra ${satstabell} for årskull 1953, alder 67 og måned 0 = NaN`,
        `  [SATS] delingstallVedVirk fra ${satstabell} for årskull 1953, alder 0 og måned 0 = -1.0`,
        "  [   ]    dtVed67m var NaN blir NaN",
        "  [   ]    dtVedVirk var NaN blir -1.0",
        "  [   ]    type var INGEN blir SATS",
        "  [FUN] overforEktefelleMottarPensjonFlagg",
        "  <BestemEksportberegningFlyt>",
        "    [HIT] AvklarEksportrettRS.FortsattMedlemFolketrygden1",
        "    [DBG] PersonenErFlyktningRS",
        "    [   ]    pg.flyktning: false",
        "    [   ]    ytelsestype: AP",
        "    [HIT] PersonenErFlyktningRS.AnvendtFlyktning_ikkeRelevant",
        "    [HIT] BestemEksportBeregningRS.IkkeEksportBeregning",
        "  </BestemEksportberegningFlyt>",
        "  <BeregnAlderspensjon2011Flyt>",
        "    [HIT] BeregnGrunnpensjonRS.SatsGiftMedPensjonist",
        "    [HIT] BeregnTilleggspensjonRS.SPT",
        "    [   ]    spt var NaN blir 4.78",
        "    [HIT] BeregnPensjonstilleggRS.IkkeRettPaPensjonstillegg",
        id === "feil"
            ? "    [ERR] RegelmotorValideringException: Mangler uttaksgrad for periode 2016-01-01"
            : "  </BeregnAlderspensjon2011Flyt>",
        ...(id === "feil" ? [] : [`</${service}EksportFlyt>`]),
    ].join("\n");

    if (id === "feil") {
        return {
            request: mockRequestData,
            response: [],
            metadata: {
                className,
                status: "error",
                info: "no.nav.pensjon.regler.exception.RegelmotorValideringException: Mangler uttaksgrad for periode 2016-01-01\n\tat no.nav.pensjon.regler.alderspensjon.Revurdering.valider(Revurdering.kt:142)",
                debugLog,
            },
        };
    }
    return {
        request: mockRequestData,
        response: mockResponseData,
        metadata: {className, status: "ok", info: "", bruktSats: sats || "PROD_20260904", debugLog},
    };
};
