/* ============================================================================
 * CONFIGURACIÓN DE TARIFAS DINÁMICAS DESDE GOOGLE SHEETS (CSV)
 * ============================================================================
 * 1. Armá una planilla en Google Sheets con estas 6 o 7 columnas (fila 1):
 *    tipo | courier_o_plataforma | zona_o_clave | modalidad | peso_o_parametro | valor | tipo_tarifa (opcional)
 *
 * 2. Ejemplos de filas válidas:
 *    logistica  | CA          | z1           | domicilio | 1     | 8900  | ecommerce
 *    logistica  | CA          | z2           | sucursal  | 5     | 18500 | mostrador
 *    logistica  | ANDREANI    | z3           | domicilio | 10    | 20100 | ecommerce
 *    logistica      | OCA         | z4           | sucursal  | 15    | 52200 | mostrador
 *    tiendanube     | envio_nube  | z1           | domicilio | 1     | 6500  |
 *    tiendanube     | app_moto    |              |           |       | 6500  |
 *    tiendanube_pct | plan        | esencial     |           |       | 2     |
 *    tiendanube_pct | pasarela    | pn_1d        |           |       | 6.40  |
 *    tiendanube_pct | cuotas      | 3            |           |       | 10.2  |
 *    meli           | general     | costo_fijo   |           |       | 1500  |
 *    meli           | general     | umbral_envio |           |       | 33000 |
 *    meli_cat       | general     | clasica      |           |       | 14    |
 *    meli_cat       | general     | premium      |           |       | 29    |
 *    meli_cat       | general     | envio_base   |           |       | 6500  |
 *    meta           | fecha_actualizacion |      |           |       | Diciembre 2026 |
 *
 *    (También se aceptan formatos como CA_MOSTRADOR en la columna 2 o
 *    domicilio_mostrador en la columna 4, y zonas legacy regional/nacional).
 *
 * 3. En Google Sheets: Archivo -> Compartir -> Publicar en la web -> Formato CSV,
 *    y pegá el enlace desde el botón "⚙️ Configurar tarifas" o en URL_TARIFAS_SHEET.
 * ============================================================================ */
const URL_TARIFAS_SHEET = "";
const FECHA_ACTUALIZACION_DEFAULT = "Diciembre 2026";
const URL_SHEET_STORAGE_KEY = "tarifas_sheet_url_v1";
const TARIFAS_CACHE_KEY = "tarifas_cache_v2";
const TARIFAS_CUSTOM_KEY = "tarifas_custom_v1";

let correoSeleccionado = 'CA';
let modoActual = 'logistica';

let costoFijoBaseMeli = 1500;
let umbralEnvioMeli = 33000;

const CATEGORIAS_MELI = [
    { id: 'general', nombre: 'General / Estándar', clasica: 0.14, premium: 0.29, envioBase: 6500 },
    { id: 'belleza', nombre: 'Belleza y Cuidado Personal', clasica: 0.14, premium: 0.29, envioBase: 5800 },
    { id: 'barberia', nombre: 'Barbería y Peluquería Pro', clasica: 0.13, premium: 0.28, envioBase: 6200 },
    { id: 'pelucas', nombre: 'Pelucas y Extensiones de Cabello', clasica: 0.14, premium: 0.29, envioBase: 5500 },
    { id: 'herramientas', nombre: 'Herramientas y Construcción', clasica: 0.13, premium: 0.28, envioBase: 7800 },
    { id: 'electronica', nombre: 'Electrónica, Audio y Video', clasica: 0.12, premium: 0.27, envioBase: 7200 },
    { id: 'celulares', nombre: 'Celulares y Telefonía', clasica: 0.10, premium: 0.25, envioBase: 6000 },
    { id: 'computacion', nombre: 'Computación y Laptops', clasica: 0.11, premium: 0.26, envioBase: 8500 },
    { id: 'ropa', nombre: 'Ropa, Calzado y Accesorios', clasica: 0.15, premium: 0.30, envioBase: 5800 },
    { id: 'hogar', nombre: 'Hogar, Muebles y Jardín', clasica: 0.135, premium: 0.285, envioBase: 9200 },
    { id: 'deportes', nombre: 'Deportes y Fitness', clasica: 0.14, premium: 0.29, envioBase: 7000 },
    { id: 'juguetes', nombre: 'Juegos y Juguetes', clasica: 0.14, premium: 0.29, envioBase: 6400 },
    { id: 'vehiculos_acc', nombre: 'Accesorios para Vehículos', clasica: 0.145, premium: 0.295, envioBase: 7500 },
    { id: 'salud', nombre: 'Salud y Equipamiento Médico', clasica: 0.13, premium: 0.28, envioBase: 6100 },
    { id: 'alimentos', nombre: 'Alimentos y Bebidas', clasica: 0.12, premium: 0.27, envioBase: 5900 }
];

let comisionMeliClasica = 0.14;
let comisionMeliPremium = 0.29;

const TARIFAS = {
    CA: {
        ecommerce: {
            z1: { sucursal: { 1: 6500, 5: 8500, 10: 11500, 15: 14500 }, domicilio: { 1: 8900, 5: 11200, 10: 14800, 15: 18500 } },
            z2: { sucursal: { 1: 7500, 5: 9800, 10: 13200, 15: 16800 }, domicilio: { 1: 10200, 5: 12900, 10: 17200, 15: 21500 } },
            z3: { sucursal: { 1: 9200, 5: 12400, 10: 16800, 15: 21500 }, domicilio: { 1: 12600, 5: 16200, 10: 21800, 15: 27400 } },
            z4: { sucursal: { 1: 11800, 5: 15800, 10: 21500, 15: 27800 }, domicilio: { 1: 15900, 5: 20500, 10: 27900, 15: 35200 } }
        },
        mostrador: {
            z1: { sucursal: { 1: 12500, 5: 16000, 10: 21500, 15: 27000 }, domicilio: { 1: 16500, 5: 20800, 10: 27500, 15: 34500 } },
            z2: { sucursal: { 1: 14500, 5: 18500, 10: 24500, 15: 31000 }, domicilio: { 1: 18900, 5: 23800, 10: 31500, 15: 39800 } },
            z3: { sucursal: { 1: 17800, 5: 23200, 10: 31200, 15: 39800 }, domicilio: { 1: 23500, 5: 29800, 10: 39800, 15: 49900 } },
            z4: { sucursal: { 1: 22800, 5: 29800, 10: 40500, 15: 51500 }, domicilio: { 1: 29800, 5: 38200, 10: 51200, 15: 64500 } }
        }
    },
    ANDREANI: {
        ecommerce: {
            z1: { sucursal: { 1: 5800, 5: 7600, 10: 10200, 15: 13000 }, domicilio: { 1: 7900, 5: 10200, 10: 13500, 15: 16900 } },
            z2: { sucursal: { 1: 6900, 5: 9200, 10: 12400, 15: 15800 }, domicilio: { 1: 8500, 5: 11400, 10: 15400, 15: 19600 } },
            z3: { sucursal: { 1: 8800, 5: 11800, 10: 15900, 15: 20200 }, domicilio: { 1: 11200, 5: 14900, 10: 20100, 15: 25600 } },
            z4: { sucursal: { 1: 11500, 5: 15400, 10: 20800, 15: 26500 }, domicilio: { 1: 14500, 5: 19400, 10: 26200, 15: 33400 } }
        },
        mostrador: {
            z1: { sucursal: { 1: 11000, 5: 14500, 10: 19000, 15: 24000 }, domicilio: { 1: 13800, 5: 18000, 10: 23800, 15: 29800 } },
            z2: { sucursal: { 1: 12800, 5: 17000, 10: 22800, 15: 28800 }, domicilio: { 1: 15800, 5: 21000, 10: 28200, 15: 35600 } },
            z3: { sucursal: { 1: 16200, 5: 21500, 10: 28900, 15: 36500 }, domicilio: { 1: 20500, 5: 27200, 10: 36500, 15: 46200 } },
            z4: { sucursal: { 1: 21000, 5: 28000, 10: 37500, 15: 47800 }, domicilio: { 1: 26500, 5: 35000, 10: 47200, 15: 59800 } }
        }
    },
    OCA: {
        ecommerce: {
            z1: { sucursal: { 1: 6800, 5: 8900, 10: 11900, 15: 15200 }, domicilio: { 1: 8800, 5: 11500, 10: 15400, 15: 19500 } },
            z2: { sucursal: { 1: 7900, 5: 10500, 10: 14100, 15: 17900 }, domicilio: { 1: 9900, 5: 13200, 10: 17800, 15: 22600 } },
            z3: { sucursal: { 1: 9500, 5: 12800, 10: 17200, 15: 21900 }, domicilio: { 1: 12200, 5: 16400, 10: 22100, 15: 28200 } },
            z4: { sucursal: { 1: 12500, 5: 16800, 10: 22600, 15: 28900 }, domicilio: { 1: 15900, 5: 21400, 10: 28900, 15: 36800 } }
        },
        mostrador: {
            z1: { sucursal: { 1: 12500, 5: 16000, 10: 21500, 15: 27500 }, domicilio: { 1: 15800, 5: 20500, 10: 27400, 15: 34800 } },
            z2: { sucursal: { 1: 14500, 5: 19000, 10: 25400, 15: 32200 }, domicilio: { 1: 18200, 5: 24000, 10: 32200, 15: 40800 } },
            z3: { sucursal: { 1: 17500, 5: 23500, 10: 31500, 15: 39900 }, domicilio: { 1: 22400, 5: 29800, 10: 40200, 15: 51200 } },
            z4: { sucursal: { 1: 22900, 5: 30500, 10: 41000, 15: 52200 }, domicilio: { 1: 28900, 5: 38800, 10: 52200, 15: 66500 } }
        }
    }
};

const ENVIO_NUBE_TARIFAS = {
    z1: { sucursal: { 1: 5900, 5: 7600, 10: 10200, 15: 13000 }, domicilio: { 1: 6500, 5: 8900, 10: 11900, 15: 15200 } },
    z2: { sucursal: { 1: 6500, 5: 8500, 10: 11400, 15: 14500 }, domicilio: { 1: 7900, 5: 10500, 10: 14200, 15: 18200 } },
    z3: { sucursal: { 1: 8200, 5: 10900, 10: 14600, 15: 18600 }, domicilio: { 1: 9900, 5: 13200, 10: 17800, 15: 22600 } },
    z4: { sucursal: { 1: 10500, 5: 13900, 10: 18800, 15: 23900 }, domicilio: { 1: 12800, 5: 17100, 10: 23100, 15: 29400 } }
};

const IVA_TN = 1.21;

const PLANES_TN = {
    inicial: 0,
    esencial: 0.02,
    impulso: 0.01,
    escala: 0.007
};

const PASARELAS_TN = {
    pn_1d: { tasaBase: 0.064, externa: false },
    pn_7d: { tasaBase: 0.0445, externa: false },
    pn_14d: { tasaBase: 0.035, externa: false },
    pn_30d: { tasaBase: 0.0299, externa: false },
    pn_transf: { tasaBase: 0.015, externa: false },
    mp_instante: { tasaBase: 0.0629, externa: true },
    mp_14d: { tasaBase: 0.0399, externa: true },
    mp_35d: { tasaBase: 0.0149, externa: true }
};

const CUOTAS_TN = {
    '1': 0,
    '2': 0.044,
    '3': 0.102,
    '6': 0.103
};

const COURIERS_TN_AUTOMATICOS = ['envio_nube', 'correo_arg', 'andreani', 'oca'];

const TARIFAS_COURIER_TN = {
    envio_nube: {
        labelBase: 'Envío Nube (Correo Arg. / Andreani / E-pick)',
        valor: 6500
    },
    app_moto: {
        labelBase: 'Envío en el día por App (CABA/GBA)',
        valor: 6500
    },
    correo_arg: {
        labelBase: 'Correo Argentino (PAQ.AR)',
        valor: 7500
    },
    andreani: {
        labelBase: 'Andreani',
        valor: 8500
    },
    oca: {
        labelBase: 'OCA (e-Pak)',
        valor: 9500
    }
};

function clonarProfundo(obj) {
    return JSON.parse(JSON.stringify(obj));
}

const DEFAULT_COSTO_FIJO_MELI = costoFijoBaseMeli;
const DEFAULT_UMBRAL_MELI = umbralEnvioMeli;
const DEFAULTS_CATEGORIAS_MELI = clonarProfundo(CATEGORIAS_MELI);
const DEFAULTS_TARIFAS = clonarProfundo(TARIFAS);
const DEFAULTS_ENVIO_NUBE = clonarProfundo(ENVIO_NUBE_TARIFAS);
const DEFAULTS_PLANES_TN = clonarProfundo(PLANES_TN);
const DEFAULTS_PASARELAS_TN = clonarProfundo(PASARELAS_TN);
const DEFAULTS_CUOTAS_TN = clonarProfundo(CUOTAS_TN);
const DEFAULTS_COURIER_TN = clonarProfundo(TARIFAS_COURIER_TN);

function cargarCategoriasMeli() {
    const selectCat = document.getElementById('categoriaMeli');
    if (!selectCat) return;
    selectCat.innerHTML = '';
    CATEGORIAS_MELI.forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.id;
        option.innerText = cat.nombre;
        selectCat.appendChild(option);
    });
    obtenerComisionesMeli();
}

function obtenerComisionesMeli() {
    const selectCat = document.getElementById('categoriaMeli');
    if (!selectCat) return;
    const catId = selectCat.value || 'general';
    const categoriaEncontrada = CATEGORIAS_MELI.find(cat => cat.id === catId);

    if (categoriaEncontrada) {
        comisionMeliClasica = categoriaEncontrada.clasica;
        comisionMeliPremium = categoriaEncontrada.premium;
        const displayEnvio = document.getElementById('displayCostoEnvio');
        if (displayEnvio) {
            displayEnvio.innerText = '$' + categoriaEncontrada.envioBase.toLocaleString('es-AR');
        }
    }
    actualizarComisionMeliDisplay();
}

function actualizarComisionMeliDisplay() {
    const tipoPub = document.getElementById('tipoPublicacion').value;
    const inputPct = document.getElementById('porcentajeComisionMeli');
    let porcentajeAplicado = (tipoPub === 'clasica') ? comisionMeliClasica : comisionMeliPremium;
    if (inputPct) {
        inputPct.innerText = (porcentajeAplicado * 100).toFixed(1) + "%";
    }
    calcular();
}

function obtenerDivisorCourier(clave) {
    if (clave === 'ANDREANI' || clave === 'OCA' || clave === 'andreani' || clave === 'oca') {
        return 4000;
    }
    return 5000;
}

function calcularPesoUnificado(pesoReal, ancho, alto, largo, divisor) {
    const pReal = Math.max(0, Number(pesoReal) || 0);
    const a = Math.max(0, Number(ancho) || 0);
    const h = Math.max(0, Number(alto) || 0);
    const l = Math.max(0, Number(largo) || 0);
    const div = divisor || 5000;

    const pesoVol = (a > 0 && h > 0 && l > 0) ? (a * h * l) / div : 0;
    const pesoCobrable = Math.max(pReal, pesoVol);

    let tramo = '1';
    if (pesoCobrable <= 1) tramo = '1';
    else if (pesoCobrable <= 5) tramo = '5';
    else if (pesoCobrable <= 10) tramo = '10';
    else tramo = '15';

    return {
        pesoReal: pReal,
        pesoVol,
        pesoCobrable,
        tramo
    };
}

function parsearCSV(textoCSV) {
    const filas = [];
    let filaActual = [];
    let campoActual = '';
    let dentroComillas = false;

    for (let i = 0; i < textoCSV.length; i++) {
        const ch = textoCSV[i];
        const next = textoCSV[i + 1];

        if (dentroComillas) {
            if (ch === '"' && next === '"') {
                campoActual += '"';
                i++;
            } else if (ch === '"') {
                dentroComillas = false;
            } else {
                campoActual += ch;
            }
        } else {
            if (ch === '"') {
                dentroComillas = true;
            } else if (ch === ',') {
                filaActual.push(campoActual.trim());
                campoActual = '';
            } else if (ch === '\r' || ch === '\n') {
                if (ch === '\r' && next === '\n') i++;
                filaActual.push(campoActual.trim());
                if (filaActual.some(col => col !== '')) {
                    filas.push(filaActual);
                }
                filaActual = [];
                campoActual = '';
            } else {
                campoActual += ch;
            }
        }
    }

    if (campoActual.length > 0 || filaActual.length > 0) {
        filaActual.push(campoActual.trim());
        if (filaActual.some(col => col !== '')) {
            filas.push(filaActual);
        }
    }

    if (filas.length === 0) return [];

    const primeraFila = filas[0].map(c => c.toLowerCase());
    const tieneCabecera = primeraFila.includes('tipo') || primeraFila.includes('valor');
    const datos = tieneCabecera ? filas.slice(1) : filas;

    return datos.map(cols => ({
        tipo: (cols[0] || '').toLowerCase(),
        courier_o_plataforma: cols[1] || '',
        zona_o_clave: cols[2] || '',
        modalidad: cols[3] || '',
        peso_o_parametro: cols[4] || '',
        valor: cols[5] || '',
        tipo_tarifa: cols[6] || ''
    }));
}

function normalizarZonaCSV(zonaRaw) {
    const z = (zonaRaw || '').trim().toLowerCase();
    if (z === 'regional') return 'z1';
    if (z === 'nacional') return 'z2';
    if (z === 'z1' || z === 'z2' || z === 'z3' || z === 'z4') return z;
    return '';
}

function obtenerFleteCourierTN(courierTN, zona, modalidad, tramo) {
    const z = (zona && ENVIO_NUBE_TARIFAS[zona]) ? zona : 'z2';
    const m = (modalidad === 'sucursal' || modalidad === 'domicilio') ? modalidad : 'domicilio';
    const t = ['1', '5', '10', '15'].includes(String(tramo)) ? String(tramo) : '1';

    if (courierTN === 'envio_nube') {
        return ENVIO_NUBE_TARIFAS[z]?.[m]?.[t] ?? TARIFAS_COURIER_TN.envio_nube.valor;
    }
    if (courierTN === 'correo_arg') {
        return TARIFAS.CA.ecommerce[z]?.[m]?.[t] ?? TARIFAS_COURIER_TN.correo_arg.valor;
    }
    if (courierTN === 'andreani') {
        return TARIFAS.ANDREANI.ecommerce[z]?.[m]?.[t] ?? TARIFAS_COURIER_TN.andreani.valor;
    }
    if (courierTN === 'oca') {
        return TARIFAS.OCA.ecommerce[z]?.[m]?.[t] ?? TARIFAS_COURIER_TN.oca.valor;
    }
    return TARIFAS_COURIER_TN[courierTN]?.valor ?? 0;
}

function actualizarOpcionesCourierTN() {
    const selectCourierTN = document.getElementById('courierTN');
    if (!selectCourierTN) return;

    const zona = document.getElementById('zonaEnvioTN')?.value || 'z2';
    const modalidad = document.getElementById('modalidadEnvioTN')?.value || 'domicilio';
    const pesoReal = obtenerNumeroDecimal('pesoRealTN');
    const ancho = obtenerNumeroDecimal('anchoTN');
    const alto = obtenerNumeroDecimal('altoTN');
    const largo = obtenerNumeroDecimal('largoTN');

    Object.keys(TARIFAS_COURIER_TN).forEach(clave => {
        const opcion = selectCourierTN.querySelector(`option[value="${clave}"]`);
        const info = TARIFAS_COURIER_TN[clave];
        if (!opcion || !info) return;

        let valorEstimado = info.valor;
        if (COURIERS_TN_AUTOMATICOS.includes(clave)) {
            const divisor = obtenerDivisorCourier(clave);
            const { tramo } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divisor);
            valorEstimado = obtenerFleteCourierTN(clave, zona, modalidad, tramo);
        }
        opcion.innerText = `${info.labelBase} - Est. $${valorEstimado.toLocaleString('es-AR')}`;
    });
}

function formatearPctES(valorDecimal) {
    const num = Number(valorDecimal) * 100;
    if (!isFinite(num)) return '0';
    return parseFloat(num.toFixed(2)).toString().replace('.', ',');
}

function parsearDecimalFlexible(texto) {
    if (texto === undefined || texto === null) return NaN;
    const limpio = String(texto).trim().replace(/[$\s%]/g, '');
    if (!limpio) return NaN;

    let normalizado = limpio;
    const ultimaComa = limpio.lastIndexOf(',');
    const ultimoPunto = limpio.lastIndexOf('.');

    if (ultimaComa !== -1 && ultimoPunto !== -1) {
        if (ultimaComa > ultimoPunto) {
            normalizado = limpio.replace(/\./g, '').replace(',', '.');
        } else {
            normalizado = limpio.replace(/,/g, '');
        }
    } else if (ultimaComa !== -1) {
        normalizado = limpio.replace(',', '.');
    }

    return parseFloat(normalizado);
}

function parsearValorCSV(valorRaw, esPorcentaje = false) {
    const limpio = String(valorRaw || '').trim().replace(/[$\s%]/g, '');
    if (!limpio) return NaN;

    const ultimaComa = limpio.lastIndexOf(',');
    const ultimoPunto = limpio.lastIndexOf('.');

    if (ultimaComa !== -1 && ultimoPunto !== -1) {
        if (ultimaComa > ultimoPunto) {
            return parseFloat(limpio.replace(/\./g, '').replace(',', '.'));
        }
        return parseFloat(limpio.replace(/,/g, ''));
    }

    if (ultimaComa !== -1) {
        return parseFloat(limpio.replace(',', '.'));
    }

    if (ultimoPunto !== -1 && !esPorcentaje && /^\d{1,3}(\.\d{3})+$/.test(limpio)) {
        return parseFloat(limpio.replace(/\./g, ''));
    }

    return parseFloat(limpio);
}

function sincronizarEtiquetasSelectsUI() {
    const selPlan = document.getElementById('planTiendanube');
    if (selPlan) {
        const opIni = selPlan.querySelector('option[value="inicial"]');
        const opEse = selPlan.querySelector('option[value="esencial"]');
        const opImp = selPlan.querySelector('option[value="impulso"]');
        const opEsc = selPlan.querySelector('option[value="escala"]');
        if (opIni) {
            opIni.innerText = PLANES_TN.inicial > 0
                ? `Inicial (${formatearPctES(PLANES_TN.inicial)}% medios externos)`
                : 'Inicial ($0/mes - Solo Pago Nube)';
        }
        if (opEse) opEse.innerText = `Esencial (${formatearPctES(PLANES_TN.esencial)}% medios externos)`;
        if (opImp) opImp.innerText = `Impulso (${formatearPctES(PLANES_TN.impulso)}% medios externos)`;
        if (opEsc) opEsc.innerText = `Escala (${formatearPctES(PLANES_TN.escala)}% medios externos)`;
    }

    const selPas = document.getElementById('pasarelaTN');
    if (selPas) {
        const labelsPas = {
            pn_1d: `Pago Nube Tarjeta/MODO - 1 día (${formatearPctES(PASARELAS_TN.pn_1d.tasaBase)}% + IVA)`,
            pn_7d: `Pago Nube Tarjeta/MODO - 7 días (${formatearPctES(PASARELAS_TN.pn_7d.tasaBase)}% + IVA)`,
            pn_14d: `Pago Nube Tarjeta/MODO - 14 días (${formatearPctES(PASARELAS_TN.pn_14d.tasaBase)}% + IVA)`,
            pn_30d: `Pago Nube Tarjeta/MODO - 30 días (${formatearPctES(PASARELAS_TN.pn_30d.tasaBase)}% + IVA)`,
            pn_transf: `Pago Nube Transferencia (${formatearPctES(PASARELAS_TN.pn_transf.tasaBase)}% + IVA)`,
            mp_instante: `Mercado Pago - Al instante (${formatearPctES(PASARELAS_TN.mp_instante.tasaBase)}% + IVA + % Plan)`,
            mp_14d: `Mercado Pago - 14 días (${formatearPctES(PASARELAS_TN.mp_14d.tasaBase)}% + IVA + % Plan)`,
            mp_35d: `Mercado Pago - 35 días (${formatearPctES(PASARELAS_TN.mp_35d.tasaBase)}% + IVA + % Plan)`
        };
        Object.keys(labelsPas).forEach(key => {
            const op = selPas.querySelector(`option[value="${key}"]`);
            if (op) op.innerText = labelsPas[key];
        });
    }

    const selCuotas = document.getElementById('cuotasTN');
    if (selCuotas) {
        const labelsCuotas = {
            '1': '1 pago / Con interés cliente (0%)',
            '2': `2 cuotas sin interés (${formatearPctES(CUOTAS_TN['2'])}% + IVA)`,
            '3': `3 cuotas sin interés (${formatearPctES(CUOTAS_TN['3'])}% + IVA)`,
            '6': `6 cuotas sin interés (${formatearPctES(CUOTAS_TN['6'])}% + IVA)`
        };
        Object.keys(labelsCuotas).forEach(key => {
            const op = selCuotas.querySelector(`option[value="${key}"]`);
            if (op) op.innerText = labelsCuotas[key];
        });
    }

    const displayFijo = document.getElementById('displayCostoFijo');
    if (displayFijo) {
        displayFijo.innerText = '$' + costoFijoBaseMeli.toLocaleString('es-AR');
    }

    obtenerComisionesMeli();
}

function actualizarBadgeEstadoTarifas(fechaTexto, origen = 'base') {
    const el = document.getElementById('estadoTarifas');
    if (!el) return;
    if (origen === 'sheet' || origen === 'cache') {
        el.innerText = `🟢 Tarifas en vivo: ${fechaTexto || FECHA_ACTUALIZACION_DEFAULT}`;
    } else if (origen === 'custom') {
        el.innerText = '🟢 Tarifas personalizadas guardadas';
    } else {
        el.innerText = '🟡 Tarifas base integradas (editables en ⚙️)';
    }
}

function aplicarFilasTarifas(filas, origen = 'sheet') {
    let fechaLeida = FECHA_ACTUALIZACION_DEFAULT;

    filas.forEach(fila => {
        const tipo = (fila.tipo || '').trim().toLowerCase();
        const col2 = (fila.courier_o_plataforma || '').trim();
        const col3 = (fila.zona_o_clave || '').trim();
        const col4 = (fila.modalidad || '').trim().toLowerCase();
        const col5 = (fila.peso_o_parametro || '').trim();
        const valorRaw = (fila.valor || '').trim();
        const col7 = (fila.tipo_tarifa || '').trim().toLowerCase();

        if (!tipo || !valorRaw) return;

        if (tipo === 'meta') {
            const claveMeta = (col2 || col3).toLowerCase();
            if (claveMeta === 'fecha_actualizacion' || claveMeta === 'fecha') {
                fechaLeida = valorRaw;
            }
            return;
        }

        const esPorcentaje = (tipo === 'tiendanube_pct') ||
            (tipo === 'meli_cat' && ['clasica', 'premium'].includes(col3.toLowerCase()));
        const valorNumerico = parsearValorCSV(valorRaw, esPorcentaje);
        if (isNaN(valorNumerico)) return;

        if (tipo === 'logistica') {
            let courierRaw = col2.toUpperCase();
            let tipoTarifa = (col7 === 'mostrador' || col7 === 'ecommerce') ? col7 : 'ecommerce';
            let modalidad = col4;

            if (courierRaw.includes('_MOSTRADOR')) {
                courierRaw = courierRaw.replace('_MOSTRADOR', '');
                tipoTarifa = 'mostrador';
            } else if (courierRaw.includes('_ECOMMERCE')) {
                courierRaw = courierRaw.replace('_ECOMMERCE', '');
                tipoTarifa = 'ecommerce';
            }

            if (modalidad.includes('_mostrador')) {
                modalidad = modalidad.replace('_mostrador', '');
                tipoTarifa = 'mostrador';
            } else if (modalidad.includes('_ecommerce')) {
                modalidad = modalidad.replace('_ecommerce', '');
                tipoTarifa = 'ecommerce';
            }

            const zona = normalizarZonaCSV(col3);
            if (zona && TARIFAS[courierRaw]?.[tipoTarifa]?.[zona]?.[modalidad] && col5) {
                TARIFAS[courierRaw][tipoTarifa][zona][modalidad][col5] = Math.round(valorNumerico);
            }
        } else if (tipo === 'tiendanube') {
            const claveTN = (col2 || col3).toLowerCase();
            const zonaTN = normalizarZonaCSV(col3);
            if (claveTN === 'envio_nube' && zonaTN && ENVIO_NUBE_TARIFAS[zonaTN]?.[col4] && col5) {
                ENVIO_NUBE_TARIFAS[zonaTN][col4][col5] = Math.round(valorNumerico);
            } else if (TARIFAS_COURIER_TN[claveTN]) {
                TARIFAS_COURIER_TN[claveTN].valor = Math.round(valorNumerico);
            }
        } else if (tipo === 'tiendanube_pct') {
            const grupo = col2.toLowerCase();
            const clave = col3.toLowerCase();
            const tasaDecimal = Math.max(0, valorNumerico / 100);
            if (grupo === 'plan' && Object.prototype.hasOwnProperty.call(PLANES_TN, clave)) {
                PLANES_TN[clave] = tasaDecimal;
            } else if (grupo === 'pasarela' && PASARELAS_TN[clave]) {
                PASARELAS_TN[clave].tasaBase = tasaDecimal;
            } else if ((grupo === 'cuotas' || grupo === 'cuota')) {
                const keyCuota = clave.replace(/^cuota_/, '');
                if (Object.prototype.hasOwnProperty.call(CUOTAS_TN, keyCuota)) {
                    CUOTAS_TN[keyCuota] = tasaDecimal;
                }
            }
        } else if (tipo === 'meli') {
            const claveMeli = (col3 || col2 || col5).toLowerCase();
            if (claveMeli === 'costo_fijo' || claveMeli === 'costofijo') {
                costoFijoBaseMeli = Math.round(valorNumerico);
            } else if (claveMeli === 'umbral_envio' || claveMeli === 'umbralenvio') {
                umbralEnvioMeli = Math.round(valorNumerico);
            }
        } else if (tipo === 'meli_cat') {
            const catId = col2.toLowerCase();
            const param = col3.toLowerCase();
            const cat = CATEGORIAS_MELI.find(c => c.id === catId);
            if (cat) {
                if (param === 'clasica') {
                    cat.clasica = Math.max(0, valorNumerico / 100);
                } else if (param === 'premium') {
                    cat.premium = Math.max(0, valorNumerico / 100);
                } else if (param === 'envio_base' || param === 'enviobase') {
                    cat.envioBase = Math.round(Math.max(0, valorNumerico));
                }
            }
        }
    });

    sincronizarEtiquetasSelectsUI();
    actualizarOpcionesCourierTN();
    actualizarBadgeEstadoTarifas(fechaLeida, origen);

    if (document.getElementById('envioTNModo')?.value === 'gratis') {
        actualizarTarifaAutomaticaTN();
    }

    calcularCostoFlete();
    calcular();
    return fechaLeida;
}

function obtenerUrlSheetActiva() {
    try {
        const guardada = localStorage.getItem(URL_SHEET_STORAGE_KEY);
        if (guardada !== null) return guardada.trim();
    } catch (e) {
        // Ignorar si localStorage no está disponible
    }
    return (typeof URL_TARIFAS_SHEET === 'string') ? URL_TARIFAS_SHEET.trim() : '';
}

function aplicarSnapshotTarifas(snapshot) {
    if (!snapshot || typeof snapshot !== 'object') return;

    if (typeof snapshot.costoFijoBaseMeli === 'number' && isFinite(snapshot.costoFijoBaseMeli)) {
        costoFijoBaseMeli = Math.round(Math.max(0, snapshot.costoFijoBaseMeli));
    }
    if (typeof snapshot.umbralEnvioMeli === 'number' && isFinite(snapshot.umbralEnvioMeli)) {
        umbralEnvioMeli = Math.round(Math.max(0, snapshot.umbralEnvioMeli));
    }

    if (snapshot.TARIFAS && typeof snapshot.TARIFAS === 'object') {
        Object.keys(TARIFAS).forEach(courier => {
            if (!snapshot.TARIFAS[courier]) return;
            Object.keys(TARIFAS[courier]).forEach(tipoTarifa => {
                if (!snapshot.TARIFAS[courier][tipoTarifa]) return;
                Object.keys(TARIFAS[courier][tipoTarifa]).forEach(zona => {
                    if (!snapshot.TARIFAS[courier][tipoTarifa][zona]) return;
                    Object.keys(TARIFAS[courier][tipoTarifa][zona]).forEach(mod => {
                        if (!snapshot.TARIFAS[courier][tipoTarifa][zona][mod]) return;
                        Object.assign(TARIFAS[courier][tipoTarifa][zona][mod], snapshot.TARIFAS[courier][tipoTarifa][zona][mod]);
                    });
                });
            });
        });
    }

    if (snapshot.ENVIO_NUBE_TARIFAS && typeof snapshot.ENVIO_NUBE_TARIFAS === 'object') {
        Object.keys(ENVIO_NUBE_TARIFAS).forEach(zona => {
            if (!snapshot.ENVIO_NUBE_TARIFAS[zona]) return;
            Object.keys(ENVIO_NUBE_TARIFAS[zona]).forEach(mod => {
                if (!snapshot.ENVIO_NUBE_TARIFAS[zona][mod]) return;
                Object.assign(ENVIO_NUBE_TARIFAS[zona][mod], snapshot.ENVIO_NUBE_TARIFAS[zona][mod]);
            });
        });
    }

    if (snapshot.PLANES_TN && typeof snapshot.PLANES_TN === 'object') {
        Object.keys(PLANES_TN).forEach(k => {
            if (typeof snapshot.PLANES_TN[k] === 'number' && isFinite(snapshot.PLANES_TN[k])) {
                PLANES_TN[k] = snapshot.PLANES_TN[k];
            }
        });
    }

    if (snapshot.PASARELAS_TN && typeof snapshot.PASARELAS_TN === 'object') {
        Object.keys(PASARELAS_TN).forEach(k => {
            const val = snapshot.PASARELAS_TN[k];
            if (val && typeof val.tasaBase === 'number' && isFinite(val.tasaBase)) {
                PASARELAS_TN[k].tasaBase = val.tasaBase;
            }
        });
    }

    if (snapshot.CUOTAS_TN && typeof snapshot.CUOTAS_TN === 'object') {
        Object.keys(CUOTAS_TN).forEach(k => {
            if (typeof snapshot.CUOTAS_TN[k] === 'number' && isFinite(snapshot.CUOTAS_TN[k])) {
                CUOTAS_TN[k] = snapshot.CUOTAS_TN[k];
            }
        });
    }

    if (Array.isArray(snapshot.CATEGORIAS_MELI)) {
        snapshot.CATEGORIAS_MELI.forEach(item => {
            const destino = CATEGORIAS_MELI.find(c => c.id === item.id);
            if (!destino) return;
            if (typeof item.clasica === 'number' && isFinite(item.clasica)) destino.clasica = item.clasica;
            if (typeof item.premium === 'number' && isFinite(item.premium)) destino.premium = item.premium;
            if (typeof item.envioBase === 'number' && isFinite(item.envioBase)) destino.envioBase = Math.round(item.envioBase);
        });
    }

    if (snapshot.TARIFAS_COURIER_TN && typeof snapshot.TARIFAS_COURIER_TN === 'object') {
        Object.keys(TARIFAS_COURIER_TN).forEach(k => {
            if (snapshot.TARIFAS_COURIER_TN[k] && typeof snapshot.TARIFAS_COURIER_TN[k].valor === 'number') {
                TARIFAS_COURIER_TN[k].valor = Math.round(snapshot.TARIFAS_COURIER_TN[k].valor);
            }
        });
    }
}

function reestablecerEnMemoriaADefaults() {
    aplicarSnapshotTarifas({
        costoFijoBaseMeli: DEFAULT_COSTO_FIJO_MELI,
        umbralEnvioMeli: DEFAULT_UMBRAL_MELI,
        CATEGORIAS_MELI: clonarProfundo(DEFAULTS_CATEGORIAS_MELI),
        TARIFAS: clonarProfundo(DEFAULTS_TARIFAS),
        ENVIO_NUBE_TARIFAS: clonarProfundo(DEFAULTS_ENVIO_NUBE),
        PLANES_TN: clonarProfundo(DEFAULTS_PLANES_TN),
        PASARELAS_TN: clonarProfundo(DEFAULTS_PASARELAS_TN),
        CUOTAS_TN: clonarProfundo(DEFAULTS_CUOTAS_TN),
        TARIFAS_COURIER_TN: clonarProfundo(DEFAULTS_COURIER_TN)
    });
}

function guardarTarifasCustom() {
    try {
        const snapshot = {
            costoFijoBaseMeli,
            umbralEnvioMeli,
            CATEGORIAS_MELI,
            TARIFAS,
            ENVIO_NUBE_TARIFAS,
            PLANES_TN,
            PASARELAS_TN,
            CUOTAS_TN,
            TARIFAS_COURIER_TN,
            timestamp: Date.now()
        };
        localStorage.setItem(TARIFAS_CUSTOM_KEY, JSON.stringify(snapshot));
    } catch (e) {
        // Ignorar si localStorage no está disponible
    }
}

function leerTarifasCustom() {
    try {
        const raw = localStorage.getItem(TARIFAS_CUSTOM_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return (parsed && typeof parsed === 'object') ? parsed : null;
    } catch (e) {
        return null;
    }
}

function leerCacheSheet() {
    try {
        const raw = localStorage.getItem(TARIFAS_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return (parsed && Array.isArray(parsed.filas) && parsed.filas.length > 0) ? parsed : null;
    } catch (e) {
        return null;
    }
}

function cargarDesdeCacheLocal() {
    const cache = leerCacheSheet();
    if (cache) {
        aplicarFilasTarifas(cache.filas, 'cache');
        return true;
    }
    sincronizarEtiquetasSelectsUI();
    actualizarOpcionesCourierTN();
    actualizarBadgeEstadoTarifas(FECHA_ACTUALIZACION_DEFAULT, 'base');
    return false;
}

function aplicarCustomSiDisponible(customData) {
    if (!customData) return false;
    aplicarSnapshotTarifas(customData);
    sincronizarEtiquetasSelectsUI();
    actualizarOpcionesCourierTN();
    actualizarBadgeEstadoTarifas('', 'custom');
    if (document.getElementById('envioTNModo')?.value === 'gratis') {
        actualizarTarifaAutomaticaTN();
    }
    calcularCostoFlete();
    calcular();
    return true;
}

async function cargarTarifasDinamicas() {
    const urlLimpia = obtenerUrlSheetActiva();
    const esUrlValida = /^https?:\/\/.+/i.test(urlLimpia);
    const custom = leerTarifasCustom();
    const cache = leerCacheSheet();

    const customTs = custom?.timestamp || 0;
    const cacheTs = cache?.timestamp || 0;

    if (custom && (!esUrlValida || customTs >= cacheTs)) {
        aplicarCustomSiDisponible(custom);
        return;
    }

    if (!esUrlValida) {
        cargarDesdeCacheLocal();
        return;
    }

    try {
        const respuesta = await fetch(urlLimpia, { cache: 'no-store' });
        if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);

        const textoCSV = await respuesta.text();
        const filas = parsearCSV(textoCSV);

        if (filas.length > 0) {
            const fechaLeida = aplicarFilasTarifas(filas, 'sheet');
            try {
                localStorage.setItem(TARIFAS_CACHE_KEY, JSON.stringify({
                    filas,
                    fecha: fechaLeida,
                    timestamp: Date.now()
                }));
            } catch (errStorage) {
                // Ignorar si localStorage no está disponible
            }
        } else {
            if (!aplicarCustomSiDisponible(custom)) {
                cargarDesdeCacheLocal();
            }
        }
    } catch (error) {
        if (!aplicarCustomSiDisponible(custom)) {
            cargarDesdeCacheLocal();
        }
    }
}

/* ============================================================================
 * MODAL DE CONFIGURACIÓN DE TARIFAS Y PORCENTAJES
 * ============================================================================ */
function mostrarMensajeConfig(texto, tipo = 'info') {
    const el = document.getElementById('cfgStatusMsg');
    if (!el) return;
    if (!texto) {
        el.style.display = 'none';
        el.innerText = '';
        el.className = 'cfg-status-msg';
        return;
    }
    el.innerText = texto;
    el.className = 'cfg-status-msg' + (tipo === 'error' ? ' cfg-error' : (tipo === 'info' ? ' cfg-info' : ''));
    el.style.display = 'block';
}

function formatearEnteroModal(input) {
    if (!input) return 0;
    const soloDigitos = input.value.replace(/\D/g, '');
    if (!soloDigitos) {
        input.value = '';
        return 0;
    }
    const numero = parseInt(soloDigitos, 10);
    input.value = numero.toLocaleString('es-AR');
    return numero;
}

function poblarSelectCategoriasMeliConfig() {
    const sel = document.getElementById('cfgMeliCatSelect');
    if (!sel) return;
    const previa = sel.value || document.getElementById('categoriaMeli')?.value || 'general';
    sel.innerHTML = '';
    CATEGORIAS_MELI.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.innerText = cat.nombre;
        sel.appendChild(opt);
    });
    if (CATEGORIAS_MELI.some(c => c.id === previa)) {
        sel.value = previa;
    }
}

function cargarCategoriaMeliEnConfig() {
    const sel = document.getElementById('cfgMeliCatSelect');
    if (!sel) return;
    const cat = CATEGORIAS_MELI.find(c => c.id === sel.value) || CATEGORIAS_MELI[0];
    if (!cat) return;

    const inClasica = document.getElementById('cfgMeliClasica');
    const inPremium = document.getElementById('cfgMeliPremium');
    const inEnvio = document.getElementById('cfgMeliEnvioBase');

    if (inClasica) inClasica.value = formatearPctES(cat.clasica);
    if (inPremium) inPremium.value = formatearPctES(cat.premium);
    if (inEnvio) inEnvio.value = Math.round(cat.envioBase).toLocaleString('es-AR');
}

function cargarPorcentajesEnConfig() {
    const setPct = (id, dec) => {
        const el = document.getElementById(id);
        if (el) el.value = formatearPctES(dec);
    };
    const setMoneda = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = Math.round(val).toLocaleString('es-AR');
    };

    setPct('cfgPlanInicial', PLANES_TN.inicial);
    setPct('cfgPlanEsencial', PLANES_TN.esencial);
    setPct('cfgPlanImpulso', PLANES_TN.impulso);
    setPct('cfgPlanEscala', PLANES_TN.escala);

    setPct('cfgPasPn1d', PASARELAS_TN.pn_1d.tasaBase);
    setPct('cfgPasPn7d', PASARELAS_TN.pn_7d.tasaBase);
    setPct('cfgPasPn14d', PASARELAS_TN.pn_14d.tasaBase);
    setPct('cfgPasPn30d', PASARELAS_TN.pn_30d.tasaBase);
    setPct('cfgPasPnTransf', PASARELAS_TN.pn_transf.tasaBase);
    setPct('cfgPasMpInst', PASARELAS_TN.mp_instante.tasaBase);
    setPct('cfgPasMp14d', PASARELAS_TN.mp_14d.tasaBase);
    setPct('cfgPasMp35d', PASARELAS_TN.mp_35d.tasaBase);

    setPct('cfgCuota2', CUOTAS_TN['2']);
    setPct('cfgCuota3', CUOTAS_TN['3']);
    setPct('cfgCuota6', CUOTAS_TN['6']);

    setMoneda('cfgMeliCostoFijo', costoFijoBaseMeli);
    setMoneda('cfgMeliUmbral', umbralEnvioMeli);

    poblarSelectCategoriasMeliConfig();
    cargarCategoriaMeliEnConfig();
}

function guardarEdicionPorcentajes(inputOpcional) {
    if (inputOpcional) {
        formatearEnteroModal(inputOpcional);
    }

    const leerPct = (id, fallback) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        const val = parsearDecimalFlexible(el.value);
        if (isNaN(val) || val < 0) return fallback;
        return val / 100;
    };

    const leerMoneda = (id, fallback) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        const digitos = el.value.replace(/\D/g, '');
        if (!digitos) return 0;
        const num = parseInt(digitos, 10);
        return isNaN(num) ? fallback : num;
    };

    PLANES_TN.inicial = leerPct('cfgPlanInicial', PLANES_TN.inicial);
    PLANES_TN.esencial = leerPct('cfgPlanEsencial', PLANES_TN.esencial);
    PLANES_TN.impulso = leerPct('cfgPlanImpulso', PLANES_TN.impulso);
    PLANES_TN.escala = leerPct('cfgPlanEscala', PLANES_TN.escala);

    PASARELAS_TN.pn_1d.tasaBase = leerPct('cfgPasPn1d', PASARELAS_TN.pn_1d.tasaBase);
    PASARELAS_TN.pn_7d.tasaBase = leerPct('cfgPasPn7d', PASARELAS_TN.pn_7d.tasaBase);
    PASARELAS_TN.pn_14d.tasaBase = leerPct('cfgPasPn14d', PASARELAS_TN.pn_14d.tasaBase);
    PASARELAS_TN.pn_30d.tasaBase = leerPct('cfgPasPn30d', PASARELAS_TN.pn_30d.tasaBase);
    PASARELAS_TN.pn_transf.tasaBase = leerPct('cfgPasPnTransf', PASARELAS_TN.pn_transf.tasaBase);
    PASARELAS_TN.mp_instante.tasaBase = leerPct('cfgPasMpInst', PASARELAS_TN.mp_instante.tasaBase);
    PASARELAS_TN.mp_14d.tasaBase = leerPct('cfgPasMp14d', PASARELAS_TN.mp_14d.tasaBase);
    PASARELAS_TN.mp_35d.tasaBase = leerPct('cfgPasMp35d', PASARELAS_TN.mp_35d.tasaBase);

    CUOTAS_TN['2'] = leerPct('cfgCuota2', CUOTAS_TN['2']);
    CUOTAS_TN['3'] = leerPct('cfgCuota3', CUOTAS_TN['3']);
    CUOTAS_TN['6'] = leerPct('cfgCuota6', CUOTAS_TN['6']);

    costoFijoBaseMeli = leerMoneda('cfgMeliCostoFijo', costoFijoBaseMeli);
    umbralEnvioMeli = leerMoneda('cfgMeliUmbral', umbralEnvioMeli);

    const catId = document.getElementById('cfgMeliCatSelect')?.value;
    const cat = CATEGORIAS_MELI.find(c => c.id === catId);
    if (cat) {
        cat.clasica = leerPct('cfgMeliClasica', cat.clasica);
        cat.premium = leerPct('cfgMeliPremium', cat.premium);
        cat.envioBase = leerMoneda('cfgMeliEnvioBase', cat.envioBase);
    }

    guardarTarifasCustom();
    sincronizarEtiquetasSelectsUI();
    actualizarBadgeEstadoTarifas('', 'custom');
    calcular();
    mostrarMensajeConfig('Porcentajes guardados y aplicados al instante.');
}

function cargarTarifasLogEnConfig() {
    const courier = document.getElementById('cfgLogCourier')?.value || 'CA';
    const selTipo = document.getElementById('cfgLogTipo');
    const tipo = selTipo?.value || 'ecommerce';
    const zona = document.getElementById('cfgLogZona')?.value || 'z1';
    const modalidad = document.getElementById('cfgLogModalidad')?.value || 'sucursal';
    const nota = document.getElementById('cfgLogNota');

    let tablaPesos = null;
    if (courier === 'ENVIO_NUBE') {
        if (selTipo) selTipo.disabled = true;
        if (nota) nota.innerText = 'Envío Nube usa una única tabla de tarifas por zona y modalidad. Cada cambio se guarda en tu navegador y actualiza fletes al instante.';
        tablaPesos = ENVIO_NUBE_TARIFAS[zona]?.[modalidad];
    } else {
        if (selTipo) selTipo.disabled = false;
        if (nota) nota.innerText = 'Elegí correo, tipo, zona y modalidad. Cada cambio se guarda en tu navegador y actualiza fletes y comparativa al instante.';
        tablaPesos = TARIFAS[courier]?.[tipo]?.[zona]?.[modalidad];
    }

    const setPeso = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = Math.round(val ?? 0).toLocaleString('es-AR');
    };

    setPeso('cfgLogPeso1', tablaPesos?.['1']);
    setPeso('cfgLogPeso5', tablaPesos?.['5']);
    setPeso('cfgLogPeso10', tablaPesos?.['10']);
    setPeso('cfgLogPeso15', tablaPesos?.['15']);
}

function guardarEdicionLogistica(input) {
    if (input) formatearEnteroModal(input);

    const courier = document.getElementById('cfgLogCourier')?.value || 'CA';
    const tipo = document.getElementById('cfgLogTipo')?.value || 'ecommerce';
    const zona = document.getElementById('cfgLogZona')?.value || 'z1';
    const modalidad = document.getElementById('cfgLogModalidad')?.value || 'sucursal';

    const tablaPesos = (courier === 'ENVIO_NUBE')
        ? ENVIO_NUBE_TARIFAS[zona]?.[modalidad]
        : TARIFAS[courier]?.[tipo]?.[zona]?.[modalidad];

    if (!tablaPesos) return;

    const leerMonto = (id, fallback) => {
        const el = document.getElementById(id);
        if (!el) return fallback;
        const digitos = el.value.replace(/\D/g, '');
        return digitos ? parseInt(digitos, 10) : 0;
    };

    tablaPesos['1'] = leerMonto('cfgLogPeso1', tablaPesos['1']);
    tablaPesos['5'] = leerMonto('cfgLogPeso5', tablaPesos['5']);
    tablaPesos['10'] = leerMonto('cfgLogPeso10', tablaPesos['10']);
    tablaPesos['15'] = leerMonto('cfgLogPeso15', tablaPesos['15']);

    if (courier === 'ENVIO_NUBE' && zona === 'z1' && modalidad === 'domicilio') {
        TARIFAS_COURIER_TN.envio_nube.valor = tablaPesos['1'];
    }

    guardarTarifasCustom();
    actualizarBadgeEstadoTarifas('', 'custom');
    actualizarOpcionesCourierTN();
    if (document.getElementById('envioTNModo')?.value === 'gratis') {
        actualizarTarifaAutomaticaTN();
    }
    calcularCostoFlete();
    calcular();
    mostrarMensajeConfig('Tarifas de envío guardadas y aplicadas al instante.');
}

function cambiarTabConfig(tab) {
    const tabs = ['sheets', 'porcentajes', 'logistica'];
    tabs.forEach(t => {
        const btn = document.getElementById(`cfg-tab-btn-${t}`);
        const panel = document.getElementById(`cfg-panel-${t}`);
        if (btn) btn.classList.toggle('active', t === tab);
        if (panel) panel.style.display = (t === tab) ? 'block' : 'none';
    });

    mostrarMensajeConfig('');

    if (tab === 'porcentajes') {
        cargarPorcentajesEnConfig();
    } else if (tab === 'logistica') {
        cargarTarifasLogEnConfig();
    }
}

function abrirModalTarifas() {
    const modal = document.getElementById('modalTarifas');
    if (!modal) return;

    const inputUrl = document.getElementById('cfgSheetUrl');
    if (inputUrl) {
        inputUrl.value = obtenerUrlSheetActiva();
    }

    cambiarTabConfig('sheets');
    cargarPorcentajesEnConfig();
    cargarTarifasLogEnConfig();
    modal.style.display = 'flex';
}

function cerrarModalTarifas() {
    const modal = document.getElementById('modalTarifas');
    if (modal) modal.style.display = 'none';
}

function cerrarModalSiBackdrop(event) {
    if (event.target && event.target.id === 'modalTarifas') {
        cerrarModalTarifas();
    }
}

async function guardarYSincronizarSheet() {
    const inputUrl = document.getElementById('cfgSheetUrl');
    const urlLimpia = (inputUrl?.value || '').trim();

    if (!urlLimpia) {
        mostrarMensajeConfig('Pegá primero el enlace CSV público de tu Google Sheet.', 'error');
        return;
    }

    if (!/^https?:\/\/.+/i.test(urlLimpia)) {
        mostrarMensajeConfig('El enlace debe empezar con https:// o http://.', 'error');
        return;
    }

    mostrarMensajeConfig('Sincronizando tarifas desde Google Sheets...', 'info');

    try {
        const respuesta = await fetch(urlLimpia, { cache: 'no-store' });
        if (!respuesta.ok) throw new Error('HTTP ' + respuesta.status);

        const textoCSV = await respuesta.text();
        const filas = parsearCSV(textoCSV);

        if (filas.length === 0) {
            mostrarMensajeConfig('La planilla se leyó vacía o sin columnas válidas. Revisá el formato CSV.', 'error');
            return;
        }

        reestablecerEnMemoriaADefaults();
        const fechaLeida = aplicarFilasTarifas(filas, 'sheet');

        try {
            localStorage.setItem(URL_SHEET_STORAGE_KEY, urlLimpia);
            localStorage.setItem(TARIFAS_CACHE_KEY, JSON.stringify({
                filas,
                fecha: fechaLeida,
                timestamp: Date.now()
            }));
            localStorage.removeItem(TARIFAS_CUSTOM_KEY);
        } catch (errStorage) {
            // Ignorar si localStorage no está disponible
        }

        cargarPorcentajesEnConfig();
        cargarTarifasLogEnConfig();
        mostrarMensajeConfig(`¡Listo! Se sincronizaron ${filas.length} filas de tu Google Sheet (${fechaLeida}).`);
    } catch (error) {
        mostrarMensajeConfig('No se pudo leer el enlace CSV. Verificá que la planilla esté publicada en la web como CSV.', 'error');
    }
}

function restaurarTarifasBase() {
    try {
        localStorage.removeItem(URL_SHEET_STORAGE_KEY);
        localStorage.removeItem(TARIFAS_CACHE_KEY);
        localStorage.removeItem(TARIFAS_CUSTOM_KEY);
    } catch (e) {
        // Ignorar si localStorage no está disponible
    }

    const inputUrl = document.getElementById('cfgSheetUrl');
    if (inputUrl) inputUrl.value = '';

    reestablecerEnMemoriaADefaults();
    sincronizarEtiquetasSelectsUI();
    actualizarOpcionesCourierTN();
    actualizarBadgeEstadoTarifas(FECHA_ACTUALIZACION_DEFAULT, 'base');

    if (document.getElementById('envioTNModo')?.value === 'gratis') {
        actualizarTarifaAutomaticaTN();
    }
    calcularCostoFlete();
    calcular();

    cargarPorcentajesEnConfig();
    cargarTarifasLogEnConfig();
    mostrarMensajeConfig('Se restauraron todos los valores base integrados.', 'info');
}

function cambiarModo(modo) {
    modoActual = modo;
    document.getElementById('tab-logistica').classList.toggle('active', modo === 'logistica');
    document.getElementById('tab-meli').classList.toggle('active', modo === 'meli');
    document.getElementById('tab-tiendanube').classList.toggle('active', modo === 'tiendanube');

    document.getElementById('panel-logistica').style.display = (modo === 'logistica') ? 'block' : 'none';
    document.getElementById('panel-meli').style.display = (modo === 'meli') ? 'block' : 'none';
    document.getElementById('panel-tiendanube').style.display = (modo === 'tiendanube') ? 'block' : 'none';

    const titulos = {
        logistica: 'Armado de Precios Directo',
        meli: 'Armado de Precios Mercado Libre',
        tiendanube: 'Armado de Precios Tiendanube'
    };
    document.getElementById('titulo-seccion').innerText = titulos[modo] || 'Armado de Precios Directo';
    calcular();
}

function seleccionarCorreo(correo) {
    correoSeleccionado = correo;
    document.getElementById('btn-ca').classList.toggle('active', correo === 'CA');
    document.getElementById('btn-andreani').classList.toggle('active', correo === 'ANDREANI');
    document.getElementById('btn-oca').classList.toggle('active', correo === 'OCA');

    let selectTipo = document.getElementById('tipoEnvio');
    let opcionCR = selectTipo.querySelector('option[value="cr"]');

    if (correo === 'ANDREANI') {
        if (selectTipo.value === 'cr') selectTipo.value = 'estandar';
        opcionCR.disabled = true;
        opcionCR.innerText = "Contra Reembolso (No disponible)";
    } else {
        opcionCR.disabled = false;
        opcionCR.innerText = "Contra Reembolso (Sucursal Oficial)";
    }
    actualizarReglasCR();
    calcularVolumetrico();
}

function actualizarReglasCR() {
    let tipoEnvio = document.getElementById('tipoEnvio').value;
    let selectModalidad = document.getElementById('modalidadEnvio');
    if (tipoEnvio === 'cr' && correoSeleccionado === 'CA') {
        selectModalidad.value = 'sucursal';
        selectModalidad.disabled = true;
    } else {
        selectModalidad.disabled = false;
    }
    calcularCostoFlete();
}

function actualizarAvisoPeso(pesoReal, elementId) {
    const el = document.getElementById(elementId);
    if (!el) return;
    if (pesoReal > 50) {
        const sugerenciaKg = (pesoReal / 1000).toFixed(3).replace(/\.?0+$/, '');
        el.innerText = `⚠️ ¿Escribiste en gramos? Si pesa ${pesoReal.toLocaleString('es-AR')} g, escribí "${sugerenciaKg}" (en kilos).`;
        el.style.display = 'block';
    } else {
        el.innerText = '';
        el.style.display = 'none';
    }
}

function calcularVolumetrico() {
    const pesoReal = obtenerNumeroDecimal('pesoRealLog');
    actualizarAvisoPeso(pesoReal, 'avisoPesoLog');
    const ancho = obtenerNumeroDecimal('ancho');
    const alto = obtenerNumeroDecimal('alto');
    const largo = obtenerNumeroDecimal('largo');
    const txtVol = document.getElementById('txtVolumetrico');
    const selectPeso = document.getElementById('pesoPaquete');

    const divisor = obtenerDivisorCourier(correoSeleccionado);
    const { pesoVol, pesoCobrable, tramo } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divisor);

    if (pesoCobrable > 0) {
        if (txtVol) {
            txtVol.innerText = `Peso cobrable: ${pesoCobrable.toFixed(2)} kg (Volumétrico: ${pesoVol.toFixed(2)} kg)`;
        }
        if (selectPeso) {
            selectPeso.value = tramo;
        }
    } else if (txtVol) {
        txtVol.innerText = "";
    }

    calcularCostoFlete();
}

function calcularCostoFlete() {
    const peso = document.getElementById('pesoPaquete')?.value || '1';
    const inputEnvio = document.getElementById('costoEnvio');
    const tipoTarifa = document.getElementById('tipoTarifaLog')?.value || 'ecommerce';
    const zona = document.getElementById('zonaEnvio')?.value || 'z2';
    const modalidad = document.getElementById('modalidadEnvio')?.value || 'domicilio';

    if (!inputEnvio) return;

    if (peso === 'manual') {
        inputEnvio.disabled = false;
        calcular();
        return;
    }

    inputEnvio.disabled = true;
    const tarifaCalculada = TARIFAS[correoSeleccionado]?.[tipoTarifa]?.[zona]?.[modalidad]?.[peso] ?? 0;
    inputEnvio.value = tarifaCalculada.toLocaleString('es-AR');
    calcular();
}

function calcularSeguroLogistica(costoProd, correo, incluir) {
    if (!incluir || costoProd <= 0) return 0;
    if (correo === 'CA') {
        return costoProd > 20000 ? Math.round(costoProd * 0.03) : 600;
    }
    return Math.round(costoProd * 0.015);
}

function usarMargenRecomendado(modo) {
    if (modo === 'logistica') {
        document.getElementById('margenGananciaLog').value = '70';
    } else if (modo === 'meli') {
        document.getElementById('margenGananciaMeli').value = '70';
    } else {
        document.getElementById('margenGananciaTN').value = '70';
    }
    calcular();
}

function actualizarReglasTiendanube() {
    const planEl = document.getElementById('planTiendanube');
    const pasarelaEl = document.getElementById('pasarelaTN');
    const avisoEl = document.getElementById('avisoPlanInicialTN');
    const courierTNEl = document.getElementById('courierTN');
    if (!planEl || !pasarelaEl) return;

    const esInicial = planEl.value === 'inicial';
    const opcionesMP = pasarelaEl.querySelectorAll('option[value^="mp_"]');
    opcionesMP.forEach(opt => {
        opt.disabled = esInicial;
    });

    if (esInicial && pasarelaEl.value.startsWith('mp_')) {
        pasarelaEl.value = 'pn_1d';
        if (avisoEl) avisoEl.style.display = 'block';
    } else if (!esInicial && avisoEl) {
        avisoEl.style.display = 'none';
    }

    if (courierTNEl) {
        const opcionOCA = courierTNEl.querySelector('option[value="oca"]');
        if (opcionOCA) {
            opcionOCA.disabled = esInicial;
        }
        if (esInicial && courierTNEl.value === 'oca') {
            courierTNEl.value = 'envio_nube';
        }
    }

    actualizarTarifaAutomaticaTN();
}

function obtenerTotalEnvioAutomaticoTN(courierTN, zona, modalidad, tramo, embalaje) {
    const flete = obtenerFleteCourierTN(courierTN, zona, modalidad, tramo);
    return flete + (Number(embalaje) || 0);
}

function calcularVolumetricoTN() {
    const courierTN = document.getElementById('courierTN')?.value || 'envio_nube';
    const pesoReal = obtenerNumeroDecimal('pesoRealTN');
    actualizarAvisoPeso(pesoReal, 'avisoPesoTN');
    const ancho = obtenerNumeroDecimal('anchoTN');
    const alto = obtenerNumeroDecimal('altoTN');
    const largo = obtenerNumeroDecimal('largoTN');
    const txtVol = document.getElementById('txtVolumetricoTN');

    const divisor = obtenerDivisorCourier(courierTN);
    const { pesoVol, pesoCobrable } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divisor);

    if (txtVol) {
        if (pesoCobrable > 0) {
            txtVol.innerText = `Peso cobrable: ${pesoCobrable.toFixed(2)} kg (Volumétrico: ${pesoVol.toFixed(2)} kg)`;
        } else {
            txtVol.innerText = "";
        }
    }

    actualizarOpcionesCourierTN();
    actualizarTarifaAutomaticaTN();
}

function actualizarTarifaAutomaticaTN() {
    const modoEnvio = document.getElementById('envioTNModo')?.value || 'cliente';
    const selectCourier = document.getElementById('courierTN');
    const inputCostoEnvio = document.getElementById('costoEnvioTN');
    if (!selectCourier || !inputCostoEnvio) {
        calcular();
        return;
    }

    actualizarOpcionesCourierTN();

    if (modoEnvio !== 'gratis') {
        calcular();
        return;
    }

    const courier = selectCourier.value;
    if (COURIERS_TN_AUTOMATICOS.includes(courier)) {
        const zona = document.getElementById('zonaEnvioTN')?.value || 'z2';
        const modalidad = document.getElementById('modalidadEnvioTN')?.value || 'domicilio';
        const pesoReal = obtenerNumeroDecimal('pesoRealTN');
        const ancho = obtenerNumeroDecimal('anchoTN');
        const alto = obtenerNumeroDecimal('altoTN');
        const largo = obtenerNumeroDecimal('largoTN');
        const embalaje = obtenerNumero('costoEmbalajeTN');
        const divisor = obtenerDivisorCourier(courier);
        const { tramo } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divisor);

        const totalEstimado = obtenerTotalEnvioAutomaticoTN(courier, zona, modalidad, tramo, embalaje);
        inputCostoEnvio.value = totalEstimado.toLocaleString('es-AR');
    }

    calcular();
}

function actualizarEnvioTN() {
    const modoEnvio = document.getElementById('envioTNModo');
    const contenedorCosto = document.getElementById('contenedorCostoEnvioTN');
    const selectCourier = document.getElementById('courierTN');
    const inputCostoEnvio = document.getElementById('costoEnvioTN');
    if (!modoEnvio || !contenedorCosto) return;

    const esGratis = modoEnvio.value === 'gratis';
    contenedorCosto.style.display = esGratis ? 'block' : 'none';

    if (esGratis && inputCostoEnvio && !inputCostoEnvio.value.trim()) {
        if (selectCourier) selectCourier.value = 'envio_nube';
        actualizarTarifaAutomaticaTN();
        return;
    }

    calcular();
}

function seleccionarCourierTN() {
    const selectCourier = document.getElementById('courierTN');
    const inputCostoEnvio = document.getElementById('costoEnvioTN');
    if (!selectCourier || !inputCostoEnvio) return;

    const seleccion = selectCourier.value;
    if (seleccion === 'manual') {
        inputCostoEnvio.value = '';
        inputCostoEnvio.focus();
        calcularVolumetricoTN();
        return;
    }

    if (seleccion === 'app_moto') {
        const embalaje = obtenerNumero('costoEmbalajeTN');
        const totalMoto = (TARIFAS_COURIER_TN.app_moto.valor || 6500) + embalaje;
        inputCostoEnvio.value = totalMoto.toLocaleString('es-AR');
        calcularVolumetricoTN();
        return;
    }

    calcularVolumetricoTN();
}

function manejarInputEmbalajeTN(input) {
    let valorLimpio = input.value.replace(/\D/g, '');
    if (valorLimpio) {
        input.value = parseInt(valorLimpio, 10).toLocaleString('es-AR');
    } else {
        input.value = '';
    }

    const courier = document.getElementById('courierTN')?.value;
    if (courier === 'app_moto') {
        const embalaje = valorLimpio ? parseInt(valorLimpio, 10) : 0;
        const totalMoto = (TARIFAS_COURIER_TN.app_moto.valor || 6500) + embalaje;
        const inputCostoEnvio = document.getElementById('costoEnvioTN');
        if (inputCostoEnvio) inputCostoEnvio.value = totalMoto.toLocaleString('es-AR');
    }

    actualizarTarifaAutomaticaTN();
}

function manejarInputCostoEnvioTN(input) {
    let valorLimpio = input.value.replace(/\D/g, '');
    if (valorLimpio) {
        input.value = parseInt(valorLimpio, 10).toLocaleString('es-AR');
    } else {
        input.value = '';
    }

    const selectCourier = document.getElementById('courierTN');
    if (selectCourier && COURIERS_TN_AUTOMATICOS.includes(selectCourier.value)) {
        const valorActual = valorLimpio ? parseInt(valorLimpio, 10) : 0;
        const zona = document.getElementById('zonaEnvioTN')?.value || 'z2';
        const modalidad = document.getElementById('modalidadEnvioTN')?.value || 'domicilio';
        const pesoReal = obtenerNumeroDecimal('pesoRealTN');
        const ancho = obtenerNumeroDecimal('anchoTN');
        const alto = obtenerNumeroDecimal('altoTN');
        const largo = obtenerNumeroDecimal('largoTN');
        const embalaje = obtenerNumero('costoEmbalajeTN');
        const divisor = obtenerDivisorCourier(selectCourier.value);
        const { tramo } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divisor);
        const tarifaEsperada = obtenerTotalEnvioAutomaticoTN(selectCourier.value, zona, modalidad, tramo, embalaje);

        if (valorActual !== tarifaEsperada) {
            selectCourier.value = 'manual';
        }
    }

    calcular();
}

function cargarEjemplo() {
    if (modoActual === 'tiendanube') {
        document.getElementById('costoProductoTN').value = '15.000';
        document.getElementById('margenGananciaTN').value = '70';

        const envioModoEl = document.getElementById('envioTNModo');
        const courierEl = document.getElementById('courierTN');
        const contenedorEnvioEl = document.getElementById('contenedorCostoEnvioTN');
        const zonaTNEl = document.getElementById('zonaEnvioTN');
        const modTNEl = document.getElementById('modalidadEnvioTN');
        const pesoRealTNEl = document.getElementById('pesoRealTN');
        const embalajeTNEl = document.getElementById('costoEmbalajeTN');

        if (envioModoEl) envioModoEl.value = 'gratis';
        if (contenedorEnvioEl) contenedorEnvioEl.style.display = 'block';
        if (courierEl) courierEl.value = 'envio_nube';
        if (zonaTNEl) zonaTNEl.value = 'z2';
        if (modTNEl) modTNEl.value = 'domicilio';
        if (pesoRealTNEl) pesoRealTNEl.value = '1';
        if (embalajeTNEl) embalajeTNEl.value = '500';

        const tipoAdsEl = document.getElementById('tipoAdsTN');
        const valorAdsEl = document.getElementById('valorAdsTN');
        if (tipoAdsEl) tipoAdsEl.value = 'pct';
        if (valorAdsEl) {
            valorAdsEl.inputMode = 'decimal';
            valorAdsEl.placeholder = '15';
            valorAdsEl.value = '15';
        }

        calcularVolumetricoTN();
    } else if (modoActual === 'meli') {
        document.getElementById('costoProductoMeli').value = '15.000';
        document.getElementById('margenGananciaMeli').value = '70';
        calcular();
    } else {
        document.getElementById('costoProductoLog').value = '15.000';
        document.getElementById('margenGananciaLog').value = '70';
        document.getElementById('pesoRealLog').value = '1';
        document.getElementById('costoEmbalajeLog').value = '500';
        calcularVolumetrico();
    }
}

function cambiarTipoAdsTN() {
    const tipoAds = document.getElementById('tipoAdsTN');
    const inputAds = document.getElementById('valorAdsTN');
    if (!tipoAds || !inputAds) return;

    if (tipoAds.value === 'cpa') {
        inputAds.inputMode = 'numeric';
        inputAds.placeholder = 'Ej: 5.000';
        if (inputAds.value.trim() === '15') {
            inputAds.value = '';
        } else if (inputAds.value) {
            formatearEntrada(inputAds);
            return;
        }
    } else {
        inputAds.inputMode = 'decimal';
        inputAds.placeholder = '15';
        if (!inputAds.value.trim()) {
            inputAds.value = '15';
        }
    }
    calcular();
}

function manejarInputAdsTN() {
    const tipoAds = document.getElementById('tipoAdsTN');
    const inputAds = document.getElementById('valorAdsTN');
    if (!tipoAds || !inputAds) return;

    if (tipoAds.value === 'cpa') {
        formatearEntrada(inputAds);
    } else {
        calcular();
    }
}

function formatearEntrada(input) {
    let valorLimpio = input.value.replace(/\D/g, '');
    if (valorLimpio) {
        input.value = parseInt(valorLimpio, 10).toLocaleString('es-AR');
    } else {
        input.value = '';
    }
    calcular();
}

function obtenerNumero(id) {
    let input = document.getElementById(id);
    if (!input || !input.value) return 0;
    let val = input.value.replace(/\D/g, '');
    const parsed = val ? parseFloat(val) : 0;
    return isNaN(parsed) ? 0 : parsed;
}

function obtenerNumeroDecimal(id) {
    let input = document.getElementById(id);
    if (!input || !input.value) return 0;
    let normalizado = input.value.replace(',', '.').replace(/[^0-9.]/g, '');
    const partes = normalizado.split('.');
    if (partes.length > 2) {
        normalizado = partes[0] + '.' + partes.slice(1).join('');
    }
    let parsed = parseFloat(normalizado);
    return isNaN(parsed) ? 0 : parsed;
}

function obtenerTasasTiendanube() {
    const plan = document.getElementById('planTiendanube')?.value || 'inicial';
    const pasarelaId = document.getElementById('pasarelaTN')?.value || 'pn_1d';
    const cuotasId = document.getElementById('cuotasTN')?.value || '1';

    const pasarelaInfo = PASARELAS_TN[pasarelaId] || PASARELAS_TN.pn_1d;
    const tasaPasarelaConIVA = pasarelaInfo.tasaBase * IVA_TN;
    const tasaTransaccionTN = pasarelaInfo.externa ? (PLANES_TN[plan] ?? 0) : 0;
    const tasaCuotasConIVA = (CUOTAS_TN[cuotasId] ?? 0) * IVA_TN;
    const tasaImpuestos = obtenerNumeroDecimal('porcentajeImpuestosTN') / 100;

    return {
        tasaPasarelaConIVA,
        tasaTransaccionTN,
        tasaCuotasConIVA,
        tasaImpuestos
    };
}

function actualizarResumenTiendanube(tasas) {
    const elPasarela = document.getElementById('tnSummaryPasarela');
    const elPlan = document.getElementById('tnSummaryPlan');
    const elCuotasImp = document.getElementById('tnSummaryCuotasImp');

    if (elPasarela) {
        elPasarela.innerText = (tasas.tasaPasarelaConIVA * 100).toFixed(1) + '%';
    }
    if (elPlan) {
        const pctPlan = tasas.tasaTransaccionTN * 100;
        elPlan.innerText = pctPlan > 0 ? (pctPlan % 1 === 0 ? pctPlan.toFixed(0) : pctPlan.toFixed(1)) + '%' : '0%';
    }
    if (elCuotasImp) {
        elCuotasImp.innerText = ((tasas.tasaCuotasConIVA + tasas.tasaImpuestos) * 100).toFixed(1) + '%';
    }
}

function actualizarMetaGanancia(costoProd, precioFinal, gananciaLimpiaAds, gananciaLimpiaOrganica) {
    const elUnidadesAds = document.getElementById('metaUnidadesAds');
    const elUnidadesOrg = document.getElementById('metaUnidadesOrganicas');
    const elBoxOrg = document.getElementById('metaBoxOrganico');
    const elLabelPrincipal = document.getElementById('labelMetaUnidadesPrincipal');
    const elInversion = document.getElementById('metaInversionMercaderia');
    const elFacturacion = document.getElementById('metaFacturacionBruta');
    const elNota = document.getElementById('metaNota');

    if (!elUnidadesAds || !elInversion || !elFacturacion) return;

    const usaAds = (modoActual === 'meli' || modoActual === 'tiendanube');
    if (elBoxOrg) elBoxOrg.style.display = usaAds ? 'flex' : 'none';
    if (elLabelPrincipal) {
        elLabelPrincipal.innerText = usaAds ? 'Ventas con Ads' : 'Ventas necesarias';
    }

    const metaTotal = obtenerNumero('metaGananciaTotal');

    if (costoProd <= 0 || metaTotal <= 0 || gananciaLimpiaAds <= 0 || precioFinal <= 0) {
        elUnidadesAds.innerText = '0 u.';
        if (elUnidadesOrg) elUnidadesOrg.innerText = '0 u.';
        elInversion.innerText = '$0';
        elFacturacion.innerText = '$0';
        if (elNota) {
            if (costoProd <= 0) {
                elNota.innerText = 'Ingresá el costo del producto para calcular cuántas ventas necesitás.';
            } else if (metaTotal <= 0) {
                elNota.innerText = 'Ingresá una meta de ganancia mayor a $0.';
            } else {
                elNota.innerText = 'Con margen o ganancia $0 no es posible alcanzar la meta.';
            }
        }
        return;
    }

    const unidadesAds = Math.ceil(metaTotal / gananciaLimpiaAds);
    const inversionMercaderia = Math.round(unidadesAds * costoProd);
    const facturacionBruta = Math.round(unidadesAds * precioFinal);

    elUnidadesAds.innerText = `${unidadesAds.toLocaleString('es-AR')} u.`;
    elInversion.innerText = `$${inversionMercaderia.toLocaleString('es-AR')}`;
    elFacturacion.innerText = `$${facturacionBruta.toLocaleString('es-AR')}`;

    let unidadesOrg = 0;
    if (usaAds && elUnidadesOrg) {
        unidadesOrg = (gananciaLimpiaOrganica > 0) ? Math.ceil(metaTotal / gananciaLimpiaOrganica) : 0;
        elUnidadesOrg.innerText = unidadesOrg > 0 ? `${unidadesOrg.toLocaleString('es-AR')} u.` : '-';
    }

    if (elNota) {
        if (usaAds && unidadesOrg > 0 && unidadesOrg < unidadesAds) {
            elNota.innerText = `Inversión y facturación calculadas sobre ${unidadesAds.toLocaleString('es-AR')} ventas con Ads (en Orgánico necesitás solo ${unidadesOrg.toLocaleString('es-AR')} u.).`;
        } else {
            elNota.innerText = `Con ${unidadesAds.toLocaleString('es-AR')} ventas ganás $${Math.round(unidadesAds * gananciaLimpiaAds).toLocaleString('es-AR')} netos.`;
        }
    }
}

function simularCanalesComparador(costoProd, margen) {
    if (costoProd <= 0) {
        return {
            logistica: { valido: false, precioFinal: 0, costosTotales: 0, gananciaNeta: 0, gananciaOrganica: 0 },
            tiendanube: { valido: false, precioFinal: 0, costosTotales: 0, gananciaNeta: 0, gananciaOrganica: 0 },
            meli: { valido: false, precioFinal: 0, costosTotales: 0, gananciaNeta: 0, gananciaOrganica: 0 }
        };
    }

    const gananciaObjetivo = costoProd * (margen / 100);

    // Contexto compartido de zona, modalidad, peso/medidas y embalaje según pestaña activa
    let zona = document.getElementById('zonaEnvio')?.value || 'z2';
    let modalidad = document.getElementById('modalidadEnvio')?.value || 'domicilio';
    let pesoReal = obtenerNumeroDecimal('pesoRealLog');
    let ancho = obtenerNumeroDecimal('ancho');
    let alto = obtenerNumeroDecimal('alto');
    let largo = obtenerNumeroDecimal('largo');
    let embalaje = obtenerNumero('costoEmbalajeLog');

    if (modoActual === 'tiendanube') {
        zona = document.getElementById('zonaEnvioTN')?.value || 'z2';
        modalidad = document.getElementById('modalidadEnvioTN')?.value || 'domicilio';
        pesoReal = obtenerNumeroDecimal('pesoRealTN');
        ancho = obtenerNumeroDecimal('anchoTN');
        alto = obtenerNumeroDecimal('altoTN');
        largo = obtenerNumeroDecimal('largoTN');
        embalaje = obtenerNumero('costoEmbalajeTN');
    }

    // 1. Canal Logística Directa
    const tipoTarifaLog = document.getElementById('tipoTarifaLog')?.value || 'ecommerce';
    const pesoPaqueteLog = document.getElementById('pesoPaquete')?.value || '1';
    let fleteLog = 0;
    if (modoActual === 'logistica' && pesoPaqueteLog === 'manual') {
        fleteLog = obtenerNumero('costoEnvio');
    } else {
        const divLog = obtenerDivisorCourier(correoSeleccionado);
        const { pesoCobrable, tramo: tramoCalc } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divLog);
        const tramoLog = (pesoCobrable > 0) ? tramoCalc : (pesoPaqueteLog !== 'manual' ? pesoPaqueteLog : '1');
        fleteLog = TARIFAS[correoSeleccionado]?.[tipoTarifaLog]?.[zona]?.[modalidad]?.[tramoLog] ?? 0;
    }
    const incluirSeguro = !!document.getElementById('incluirSeguroLog')?.checked;
    const seguroLog = calcularSeguroLogistica(costoProd, correoSeleccionado, incluirSeguro);
    const tipoEnvioCR = document.getElementById('tipoEnvio')?.value || 'estandar';
    const tasaCR = (tipoEnvioCR === 'cr') ? (correoSeleccionado === 'CA' ? 0.05 : 0.04) : 0;
    const tasaImpLog = obtenerNumeroDecimal('porcentajeImpuestosLog') / 100;
    const tasaTotalLog = tasaCR + tasaImpLog;

    let resLog = { valido: false, precioFinal: 0, costosTotales: 0, gananciaNeta: 0, gananciaOrganica: 0 };
    if (tasaTotalLog < 1) {
        const precioLog = Math.ceil((costoProd + gananciaObjetivo + fleteLog + embalaje + seguroLog) / (1 - tasaTotalLog));
        const comLog = Math.round(precioLog * tasaCR);
        const impLog = Math.round(precioLog * tasaImpLog);
        const ganLog = precioLog - comLog - impLog - fleteLog - embalaje - seguroLog - costoProd;
        resLog = {
            valido: true,
            precioFinal: precioLog,
            costosTotales: Math.max(0, Math.round(precioLog - costoProd - ganLog)),
            gananciaNeta: ganLog,
            gananciaOrganica: ganLog
        };
    }

    // 2. Canal Tiendanube (siempre con Envío Gratis absorbido para esa misma zona/peso y pasarela elegida)
    const tasasTN = obtenerTasasTiendanube();
    const courierTN = document.getElementById('courierTN')?.value || 'envio_nube';
    let costoEnvioAbsorbidoTN = 0;
    if (modoActual === 'tiendanube' && (courierTN === 'manual' || courierTN === 'app_moto') && document.getElementById('envioTNModo')?.value === 'gratis') {
        costoEnvioAbsorbidoTN = obtenerNumero('costoEnvioTN');
    } else {
        const courierParaComparar = COURIERS_TN_AUTOMATICOS.includes(courierTN) ? courierTN : 'envio_nube';
        const divTN = obtenerDivisorCourier(courierParaComparar);
        const { tramo: tramoTN } = calcularPesoUnificado(pesoReal, ancho, alto, largo, divTN);
        costoEnvioAbsorbidoTN = obtenerTotalEnvioAutomaticoTN(courierParaComparar, zona, modalidad, tramoTN, embalaje);
    }
    const tipoAdsTN = document.getElementById('tipoAdsTN')?.value || 'pct';
    const tasaAdsTN = (tipoAdsTN === 'pct') ? (obtenerNumeroDecimal('valorAdsTN') / 100) : 0;
    const cpaAdsTN = (tipoAdsTN === 'cpa') ? obtenerNumero('valorAdsTN') : 0;
    const tasaTotalTN = tasasTN.tasaPasarelaConIVA + tasasTN.tasaTransaccionTN + tasasTN.tasaCuotasConIVA + tasasTN.tasaImpuestos + tasaAdsTN;

    let resTN = { valido: false, precioFinal: 0, costosTotales: 0, gananciaNeta: 0, gananciaOrganica: 0 };
    if (tasaTotalTN < 1) {
        const precioTN = Math.ceil((costoProd + gananciaObjetivo + costoEnvioAbsorbidoTN + cpaAdsTN) / (1 - tasaTotalTN));
        const mPasarela = Math.round(precioTN * tasasTN.tasaPasarelaConIVA);
        const mPlan = Math.round(precioTN * tasasTN.tasaTransaccionTN);
        const mCuotas = Math.round(precioTN * tasasTN.tasaCuotasConIVA);
        const mImp = Math.round(precioTN * tasasTN.tasaImpuestos);
        const mAds = (tipoAdsTN === 'pct') ? Math.round(precioTN * tasaAdsTN) : Math.round(cpaAdsTN);
        const ganTN = precioTN - mPasarela - mPlan - mCuotas - costoEnvioAbsorbidoTN - mImp - mAds - costoProd;
        resTN = {
            valido: true,
            precioFinal: precioTN,
            costosTotales: Math.max(0, Math.round(precioTN - costoProd - ganTN)),
            gananciaNeta: ganTN,
            gananciaOrganica: ganTN + mAds
        };
    }

    // 3. Canal Mercado Libre
    const tipoPubMeli = document.getElementById('tipoPublicacion')?.value || 'clasica';
    const repMeli = document.getElementById('reputacionMeli')?.value || 'verde';
    const catIdMeli = document.getElementById('categoriaMeli')?.value || 'general';
    const catMeli = CATEGORIAS_MELI.find(c => c.id === catIdMeli) || CATEGORIAS_MELI[0];
    const pctMeli = (tipoPubMeli === 'clasica') ? catMeli.clasica : catMeli.premium;
    const descEnvioMeli = (repMeli === 'verde') ? 0.50 : (repMeli === 'amarillo') ? 0.40 : 0;
    const envioMeli = catMeli.envioBase * (1 - descEnvioMeli);
    const pctAdsMeli = obtenerNumeroDecimal('porcentajeAds') / 100;
    const pctImpMeli = obtenerNumeroDecimal('porcentajeImpuestos') / 100;
    const tasaTotalMeli = pctMeli + pctAdsMeli + pctImpMeli;

    let resMeli = { valido: false, precioFinal: 0, costosTotales: 0, gananciaNeta: 0, gananciaOrganica: 0 };
    if (tasaTotalMeli < 1) {
        let fijoMeli = costoFijoBaseMeli;
        let precioMeli = Math.ceil((costoProd + gananciaObjetivo + envioMeli + fijoMeli) / (1 - tasaTotalMeli));
        if (precioMeli >= umbralEnvioMeli) {
            fijoMeli = 0;
            precioMeli = Math.ceil((costoProd + gananciaObjetivo + envioMeli) / (1 - tasaTotalMeli));
        }
        const mComMeli = Math.round(precioMeli * pctMeli);
        const mAdsMeli = Math.round(precioMeli * pctAdsMeli);
        const mImpMeli = Math.round(precioMeli * pctImpMeli);
        const ganMeli = precioMeli - mComMeli - fijoMeli - envioMeli - mImpMeli - mAdsMeli - costoProd;
        resMeli = {
            valido: true,
            precioFinal: precioMeli,
            costosTotales: Math.max(0, Math.round(precioMeli - costoProd - ganMeli)),
            gananciaNeta: ganMeli,
            gananciaOrganica: ganMeli + mAdsMeli
        };
    }

    return {
        logistica: resLog,
        tiendanube: resTN,
        meli: resMeli
    };
}

function actualizarComparadorCanales(costoProd, margen) {
    const tbody = document.getElementById('tbodyComparador');
    if (!tbody) return;

    const metaTotal = obtenerNumero('metaGananciaTotal');
    const resultados = simularCanalesComparador(costoProd, margen);
    const lista = [
        { key: 'logistica', nombre: 'Logística Directa', ...resultados.logistica },
        { key: 'tiendanube', nombre: 'Tiendanube', ...resultados.tiendanube },
        { key: 'meli', nombre: 'Mercado Libre', ...resultados.meli }
    ];

    const validos = lista.filter(item => item.valido);
    let minCosto = Infinity;
    let maxCosto = -Infinity;

    validos.forEach(item => {
        if (item.costosTotales < minCosto) minCosto = item.costosTotales;
        if (item.costosTotales > maxCosto) maxCosto = item.costosTotales;
    });

    tbody.innerHTML = lista.map(item => {
        if (costoProd <= 0) {
            return `<tr>
                <td>${item.nombre}</td>
                <td>$0</td>
                <td>$0</td>
                <td>-</td>
                <td><span class="comp-badge comp-neutral">-</span></td>
            </tr>`;
        }

        if (!item.valido) {
            return `<tr>
                <td>${item.nombre}</td>
                <td>Tasa ≥ 100%</td>
                <td>-</td>
                <td>-</td>
                <td><span class="comp-badge comp-expensive">Revisar %</span></td>
            </tr>`;
        }

        let badgeHTML = '<span class="comp-badge comp-neutral">Intermedio</span>';
        if (validos.length >= 2 && minCosto !== maxCosto) {
            if (item.costosTotales === minCosto) {
                badgeHTML = '<span class="comp-badge comp-cheapest">Más económico</span>';
            } else if (item.costosTotales === maxCosto) {
                badgeHTML = '<span class="comp-badge comp-expensive">Más caro</span>';
            }
        } else if (validos.length === 1) {
            badgeHTML = '<span class="comp-badge comp-neutral">Único válido</span>';
        }

        let ventasMetaTxt = '-';
        if (metaTotal > 0 && item.gananciaNeta > 0) {
            const unidades = Math.ceil(metaTotal / item.gananciaNeta);
            ventasMetaTxt = `${unidades.toLocaleString('es-AR')} u.`;
        }

        return `<tr>
            <td>${item.nombre}</td>
            <td>$${item.precioFinal.toLocaleString('es-AR')}</td>
            <td>$${item.costosTotales.toLocaleString('es-AR')}</td>
            <td>${ventasMetaTxt}</td>
            <td>${badgeHTML}</td>
        </tr>`;
    }).join('');
}

function calcular() {
    let idCosto = (modoActual === 'logistica')
        ? 'costoProductoLog'
        : (modoActual === 'meli') ? 'costoProductoMeli' : 'costoProductoTN';
    let idMargen = (modoActual === 'logistica')
        ? 'margenGananciaLog'
        : (modoActual === 'meli') ? 'margenGananciaMeli' : 'margenGananciaTN';

    let costoProd = obtenerNumero(idCosto);
    let margen = obtenerNumeroDecimal(idMargen);
    let badge = document.getElementById('badgeEstado');

    let rowComisionTN = document.getElementById('row-comision-tn');
    let rowCuotasTN = document.getElementById('row-cuotas-tn');
    let rowFijoMeli = document.getElementById('row-fijo-meli');
    let rowEnvioDirecto = document.getElementById('row-envio-directo');
    let rowEmbalajeLog = document.getElementById('row-embalaje-log');
    let rowSeguroLog = document.getElementById('row-seguro-log');
    let rowAds = document.getElementById('row-ads');
    let rowImpuestos = document.getElementById('row-impuestos');
    let rowGananciaOrganica = document.getElementById('row-ganancia-organica');

    let labelComisionPrincipal = document.getElementById('label-comision-principal');
    let labelEnvioDirecto = document.getElementById('label-envio-directo');
    let labelAds = document.getElementById('label-ads');
    let labelGananciaPrincipal = document.getElementById('label-ganancia-principal');
    let labelGananciaOrganica = document.getElementById('label-ganancia-organica');

    let tasasTN = null;
    if (modoActual === 'tiendanube') {
        tasasTN = obtenerTasasTiendanube();
        actualizarResumenTiendanube(tasasTN);
    }

    if (costoProd <= 0) {
        document.getElementById('precioPublicado').innerText = "$0";
        document.getElementById('contenedorPrecioLista').style.display = 'none';
        document.getElementById('gananciaNeta').innerText = "$0";
        document.getElementById('gananciaOrganica').innerText = "$0";
        document.getElementById('comisionCobrada').innerText = "$0";
        if (document.getElementById('montoComisionTN')) document.getElementById('montoComisionTN').innerText = "$0";
        if (document.getElementById('montoCuotasTN')) document.getElementById('montoCuotasTN').innerText = "$0";
        if (document.getElementById('montoEmbalajeLog')) document.getElementById('montoEmbalajeLog').innerText = "$0";
        if (document.getElementById('montoSeguroLog')) document.getElementById('montoSeguroLog').innerText = "$0";
        document.getElementById('montoFijoMeli').innerText = "$0";
        document.getElementById('montoEnvioDirecto').innerText = "$0";
        document.getElementById('montoAds').innerText = "$0";
        document.getElementById('montoImpuestos').innerText = "$0";
        document.getElementById('porcentajeReal').innerText = "0%";
        badge.style.display = "none";

        if (modoActual === 'logistica') {
            if (rowComisionTN) rowComisionTN.style.display = 'none';
            if (rowCuotasTN) rowCuotasTN.style.display = 'none';
            if (rowEmbalajeLog) rowEmbalajeLog.style.display = 'none';
            if (rowSeguroLog) rowSeguroLog.style.display = 'none';
            rowFijoMeli.style.display = 'none';
            rowEnvioDirecto.style.display = 'flex';
            rowAds.style.display = 'none';
            rowImpuestos.style.display = 'none';
            rowGananciaOrganica.style.display = 'none';
            if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
            if (labelEnvioDirecto) labelEnvioDirecto.innerText = 'Costo de Flete Incluido';
            labelGananciaPrincipal.innerText = 'Ganancia Neta';
        } else if (modoActual === 'meli') {
            if (rowComisionTN) rowComisionTN.style.display = 'none';
            if (rowCuotasTN) rowCuotasTN.style.display = 'none';
            if (rowEmbalajeLog) rowEmbalajeLog.style.display = 'none';
            if (rowSeguroLog) rowSeguroLog.style.display = 'none';
            rowEnvioDirecto.style.display = 'none';
            rowAds.style.display = 'flex';
            rowImpuestos.style.display = 'flex';
            rowGananciaOrganica.style.display = 'flex';
            if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
            if (labelAds) labelAds.innerText = 'Reserva Publicidad / Product Ads';
            labelGananciaPrincipal.innerText = 'Ganancia Neta (Venta con Ads)';
            if (labelGananciaOrganica) labelGananciaOrganica.innerText = 'Ganancia Neta (Venta Orgánica)';
        } else {
            if (rowEmbalajeLog) rowEmbalajeLog.style.display = 'none';
            if (rowSeguroLog) rowSeguroLog.style.display = 'none';
            rowFijoMeli.style.display = 'none';
            rowAds.style.display = 'flex';
            rowImpuestos.style.display = 'flex';
            rowGananciaOrganica.style.display = 'flex';
            if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Pasarela (c/IVA)';
            if (labelAds) labelAds.innerText = 'Reserva Publicidad Meta Ads';
            labelGananciaPrincipal.innerText = 'Ganancia Neta (Venta por Meta Ads)';
            if (labelGananciaOrganica) labelGananciaOrganica.innerText = 'Ganancia Neta (Venta Orgánica / Sin Ads)';
        }

        actualizarMetaGanancia(0, 0, 0, 0);
        actualizarComparadorCanales(0, margen);
        return;
    }

    let gananciaObjetivo = costoProd * (margen / 100);
    let precioFinal = 0;
    let comisionMonto = 0;
    let costoEnvioFinal = 0;
    let costoFijoUnidad = 0;
    let montoAds = 0;
    let montoImpuestos = 0;
    let gananciaLimpiaAds = 0;
    let gananciaLimpiaOrganica = 0;

    if (modoActual === 'logistica') {
        if (rowComisionTN) rowComisionTN.style.display = 'none';
        if (rowCuotasTN) rowCuotasTN.style.display = 'none';
        rowFijoMeli.style.display = 'none';
        rowEnvioDirecto.style.display = 'flex';
        rowAds.style.display = 'none';
        rowGananciaOrganica.style.display = 'none';
        if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
        if (labelEnvioDirecto) labelEnvioDirecto.innerText = 'Costo de Flete Incluido';
        labelGananciaPrincipal.innerText = 'Ganancia Neta';

        costoEnvioFinal = obtenerNumero('costoEnvio');
        const costoEmbalaje = obtenerNumero('costoEmbalajeLog');
        const incluirSeguro = !!document.getElementById('incluirSeguroLog')?.checked;
        const montoSeguro = calcularSeguroLogistica(costoProd, correoSeleccionado, incluirSeguro);

        const tipoEnvio = document.getElementById('tipoEnvio')?.value || 'estandar';
        const tasaComisionCR = (tipoEnvio === 'cr') ? ((correoSeleccionado === 'CA') ? 0.05 : 0.04) : 0;
        const tasaImpuestosLog = obtenerNumeroDecimal('porcentajeImpuestosLog') / 100;
        const tasaTotalLog = tasaComisionCR + tasaImpuestosLog;

        if (tasaTotalLog >= 1) {
            document.getElementById('precioPublicado').innerText = "Tasa ≥ 100%";
            document.getElementById('contenedorPrecioLista').style.display = 'none';
            badge.style.display = "none";
            actualizarMetaGanancia(costoProd, 0, 0, 0);
            actualizarComparadorCanales(costoProd, margen);
            return;
        }

        const subtotalNecesario = costoProd + gananciaObjetivo + costoEnvioFinal + costoEmbalaje + montoSeguro;
        precioFinal = Math.ceil(subtotalNecesario / (1 - tasaTotalLog));
        comisionMonto = Math.round(precioFinal * tasaComisionCR);
        montoImpuestos = Math.round(precioFinal * tasaImpuestosLog);

        if (rowEmbalajeLog) {
            rowEmbalajeLog.style.display = costoEmbalaje > 0 ? 'flex' : 'none';
            document.getElementById('montoEmbalajeLog').innerText = "$" + costoEmbalaje.toLocaleString('es-AR');
        }
        if (rowSeguroLog) {
            rowSeguroLog.style.display = montoSeguro > 0 ? 'flex' : 'none';
            document.getElementById('montoSeguroLog').innerText = "$" + montoSeguro.toLocaleString('es-AR');
        }
        rowImpuestos.style.display = (tasaImpuestosLog > 0) ? 'flex' : 'none';

        gananciaLimpiaAds = precioFinal - comisionMonto - montoImpuestos - costoEnvioFinal - costoEmbalaje - montoSeguro - costoProd;
        document.getElementById('montoEnvioDirecto').innerText = "$" + costoEnvioFinal.toLocaleString('es-AR');

    } else if (modoActual === 'meli') {
        if (rowComisionTN) rowComisionTN.style.display = 'none';
        if (rowCuotasTN) rowCuotasTN.style.display = 'none';
        if (rowEmbalajeLog) rowEmbalajeLog.style.display = 'none';
        if (rowSeguroLog) rowSeguroLog.style.display = 'none';
        rowEnvioDirecto.style.display = 'none';
        rowAds.style.display = 'flex';
        rowImpuestos.style.display = 'flex';
        rowGananciaOrganica.style.display = 'flex';
        if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
        if (labelAds) labelAds.innerText = 'Reserva Publicidad / Product Ads';
        labelGananciaPrincipal.innerText = 'Ganancia Neta (Venta con Ads)';
        if (labelGananciaOrganica) labelGananciaOrganica.innerText = 'Ganancia Neta (Venta Orgánica)';

        let tipoPub = document.getElementById('tipoPublicacion').value;
        let rep = document.getElementById('reputacionMeli').value;

        const selectCat = document.getElementById('categoriaMeli');
        const catId = selectCat ? selectCat.value : 'general';
        const categoriaEncontrada = CATEGORIAS_MELI.find(cat => cat.id === catId);
        let baseEnvioMeli = categoriaEncontrada ? categoriaEncontrada.envioBase : 6500;

        let pctAds = obtenerNumeroDecimal('porcentajeAds') / 100;
        let pctImpuestos = obtenerNumeroDecimal('porcentajeImpuestos') / 100;
        let pctMeli = (tipoPub === 'clasica') ? comisionMeliClasica : comisionMeliPremium;

        const txtPorcentaje = document.getElementById('porcentajeComisionMeli');
        if (txtPorcentaje) {
            txtPorcentaje.innerText = (pctMeli * 100).toFixed(1) + "%";
        }

        let descEnvio = (rep === 'verde') ? 0.50 : (rep === 'amarillo') ? 0.40 : 0;
        costoEnvioFinal = baseEnvioMeli * (1 - descEnvio);

        let tasaTotalCargas = pctMeli + pctAds + pctImpuestos;

        if (tasaTotalCargas >= 1) {
            document.getElementById('precioPublicado').innerText = "Tasa ≥ 100%";
            document.getElementById('contenedorPrecioLista').style.display = 'none';
            badge.style.display = "none";
            actualizarMetaGanancia(costoProd, 0, 0, 0);
            actualizarComparadorCanales(costoProd, margen);
            return;
        }

        costoFijoUnidad = costoFijoBaseMeli;
        let subtotalFijo = costoProd + gananciaObjetivo + costoEnvioFinal + costoFijoUnidad;
        precioFinal = Math.ceil(subtotalFijo / (1 - tasaTotalCargas));

        if (precioFinal >= umbralEnvioMeli) {
            costoFijoUnidad = 0;
            subtotalFijo = costoProd + gananciaObjetivo + costoEnvioFinal + costoFijoUnidad;
            precioFinal = Math.ceil(subtotalFijo / (1 - tasaTotalCargas));
        }

        if (costoFijoUnidad > 0) {
            rowFijoMeli.style.display = 'flex';
            document.getElementById('montoFijoMeli').innerText = "$" + costoFijoUnidad.toLocaleString('es-AR');
            document.getElementById('displayCostoFijo').innerText = "$" + costoFijoUnidad.toLocaleString('es-AR');
        } else {
            rowFijoMeli.style.display = 'none';
            const textoUmbral = (umbralEnvioMeli % 1000 === 0)
                ? `$${umbralEnvioMeli / 1000}k`
                : `$${umbralEnvioMeli.toLocaleString('es-AR')}`;
            document.getElementById('displayCostoFijo').innerText = `Exento (>${textoUmbral})`;
        }

        comisionMonto = Math.round(precioFinal * pctMeli);
        montoAds = Math.round(precioFinal * pctAds);
        montoImpuestos = Math.round(precioFinal * pctImpuestos);

        gananciaLimpiaAds = precioFinal - comisionMonto - costoFijoUnidad - costoEnvioFinal - montoImpuestos - montoAds - costoProd;
        gananciaLimpiaOrganica = gananciaLimpiaAds + montoAds;
    } else {
        if (rowEmbalajeLog) rowEmbalajeLog.style.display = 'none';
        if (rowSeguroLog) rowSeguroLog.style.display = 'none';
        rowFijoMeli.style.display = 'none';
        rowAds.style.display = 'flex';
        rowImpuestos.style.display = 'flex';
        rowGananciaOrganica.style.display = 'flex';
        if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Pasarela (c/IVA)';
        if (labelAds) labelAds.innerText = 'Reserva Publicidad Meta Ads';
        labelGananciaPrincipal.innerText = 'Ganancia Neta (Venta por Meta Ads)';
        if (labelGananciaOrganica) labelGananciaOrganica.innerText = 'Ganancia Neta (Venta Orgánica / Sin Ads)';

        const envioModo = document.getElementById('envioTNModo')?.value || 'cliente';
        const costoEnvioAbsorbido = (envioModo === 'gratis') ? obtenerNumero('costoEnvioTN') : 0;

        const tipoAds = document.getElementById('tipoAdsTN')?.value || 'pct';
        const tasaAdsPct = (tipoAds === 'pct') ? (obtenerNumeroDecimal('valorAdsTN') / 100) : 0;
        const costoAdsFijoCPA = (tipoAds === 'cpa') ? obtenerNumero('valorAdsTN') : 0;

        const {
            tasaPasarelaConIVA,
            tasaTransaccionTN,
            tasaCuotasConIVA,
            tasaImpuestos
        } = tasasTN;

        const tasaTotal = tasaPasarelaConIVA + tasaTransaccionTN + tasaCuotasConIVA + tasaImpuestos + tasaAdsPct;

        if (tasaTotal >= 1) {
            document.getElementById('precioPublicado').innerText = "Tasa ≥ 100%";
            document.getElementById('contenedorPrecioLista').style.display = 'none';
            badge.style.display = "none";
            actualizarMetaGanancia(costoProd, 0, 0, 0);
            actualizarComparadorCanales(costoProd, margen);
            return;
        }

        const subtotalFijoTN = costoProd + gananciaObjetivo + costoEnvioAbsorbido + costoAdsFijoCPA;
        precioFinal = Math.ceil(subtotalFijoTN / (1 - tasaTotal));

        comisionMonto = Math.round(precioFinal * tasaPasarelaConIVA);
        const montoComisionTN = Math.round(precioFinal * tasaTransaccionTN);
        const montoCuotas = Math.round(precioFinal * tasaCuotasConIVA);
        montoImpuestos = Math.round(precioFinal * tasaImpuestos);
        montoAds = (tipoAds === 'pct') ? Math.round(precioFinal * tasaAdsPct) : Math.round(costoAdsFijoCPA);

        if (rowComisionTN) {
            rowComisionTN.style.display = (montoComisionTN > 0) ? 'flex' : 'none';
            const elComisionTN = document.getElementById('montoComisionTN');
            if (elComisionTN) elComisionTN.innerText = "$" + montoComisionTN.toLocaleString('es-AR');
        }

        if (rowCuotasTN) {
            rowCuotasTN.style.display = (montoCuotas > 0) ? 'flex' : 'none';
            const elCuotasTN = document.getElementById('montoCuotasTN');
            if (elCuotasTN) elCuotasTN.innerText = "$" + montoCuotas.toLocaleString('es-AR');
        }

        if (envioModo === 'gratis' && costoEnvioAbsorbido > 0) {
            rowEnvioDirecto.style.display = 'flex';
            if (labelEnvioDirecto) labelEnvioDirecto.innerText = 'Costo de Envío + Embalaje Absorbido';
            document.getElementById('montoEnvioDirecto').innerText = "$" + costoEnvioAbsorbido.toLocaleString('es-AR');
        } else {
            rowEnvioDirecto.style.display = 'none';
        }

        gananciaLimpiaAds = precioFinal - comisionMonto - montoComisionTN - montoCuotas - costoEnvioAbsorbido - montoImpuestos - montoAds - costoProd;
        gananciaLimpiaOrganica = gananciaLimpiaAds + montoAds;
    }

    // --- CÁLCULO DE PRECIO DE LISTA (TACHADO) ---
    let pctDescuento = obtenerNumeroDecimal('porcentajeDescuento');
    let contenedorPrecioLista = document.getElementById('contenedorPrecioLista');
    let precioListaEl = document.getElementById('precioLista');
    let badgeDescuentoEl = document.getElementById('badgeDescuento');

    if (pctDescuento > 0 && pctDescuento < 100 && precioFinal > 0) {
        let precioLista = Math.ceil(precioFinal / (1 - (pctDescuento / 100)));
        precioListaEl.innerText = "$" + precioLista.toLocaleString('es-AR');
        badgeDescuentoEl.innerText = pctDescuento + "% OFF";
        contenedorPrecioLista.style.display = 'flex';
    } else {
        contenedorPrecioLista.style.display = 'none';
    }

    let rentabilidadEfectivaNum = (costoProd > 0) ? ((gananciaLimpiaAds / costoProd) * 100) : 0;
    if (!isFinite(rentabilidadEfectivaNum) || isNaN(rentabilidadEfectivaNum)) rentabilidadEfectivaNum = 0;
    let rentabilidadEfectiva = rentabilidadEfectivaNum.toFixed(1);

    document.getElementById('precioPublicado').innerText = "$" + precioFinal.toLocaleString('es-AR');
    document.getElementById('gananciaNeta').innerText = "$" + Math.round(gananciaLimpiaAds).toLocaleString('es-AR');
    document.getElementById('gananciaOrganica').innerText = "$" + Math.round(gananciaLimpiaOrganica).toLocaleString('es-AR');
    document.getElementById('comisionCobrada').innerText = "$" + comisionMonto.toLocaleString('es-AR');
    document.getElementById('montoAds').innerText = "$" + montoAds.toLocaleString('es-AR');
    document.getElementById('montoImpuestos').innerText = "$" + montoImpuestos.toLocaleString('es-AR');
    document.getElementById('porcentajeReal').innerText = rentabilidadEfectiva + "% ";

    badge.style.display = "inline-block";
    if (rentabilidadEfectivaNum < 25) {
        badge.innerText = "Riesgo";
        badge.className = "badge-status status-low";
    } else if (rentabilidadEfectivaNum <= 60) {
        badge.innerText = "Saludable";
        badge.className = "badge-status status-good";
    } else {
        badge.innerText = "Excelente";
        badge.className = "badge-status status-great";
    }

    actualizarMetaGanancia(costoProd, precioFinal, gananciaLimpiaAds, gananciaLimpiaOrganica);
    actualizarComparadorCanales(costoProd, margen);
}

document.addEventListener('DOMContentLoaded', () => {
    cargarCategoriasMeli();
    calcularCostoFlete();
    actualizarReglasTiendanube();
    actualizarEnvioTN();
    cargarTarifasDinamicas();

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            const modal = document.getElementById('modalTarifas');
            if (modal && modal.style.display !== 'none') {
                cerrarModalTarifas();
            }
        }
    });

    const btnProbar = document.querySelector('.btn-hero-probar');
    const calculadoraSeccion = document.getElementById('calculadora');

    if (btnProbar && calculadoraSeccion) {
        btnProbar.addEventListener('click', (e) => {
            e.preventDefault();
            btnProbar.classList.add('slide-bottom');
            setTimeout(() => {
                calculadoraSeccion.scrollIntoView({ behavior: 'smooth' });
            }, 400);
        });
    }
});
