let correoSeleccionado = 'CA';
let modoActual = 'logistica';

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

const TARIFAS = {
    CA: {
        regional: { sucursal: { 1: 14500, 5: 18000, 10: 24000 }, domicilio: { 1: 18400, 5: 21800, 10: 29300 } },
        nacional: { sucursal: { 1: 19500, 5: 24000, 10: 33000 }, domicilio: { 1: 24900, 5: 30200, 10: 42600 } }
    },
    ANDREANI: {
        regional: { sucursal: { 1: 11000, 5: 14500, 10: 19000 }, domicilio: { 1: 13000, 5: 17000, 10: 23000 } },
        nacional: { sucursal: { 1: 14000, 5: 18500, 10: 24000 }, domicilio: { 1: 16500, 5: 22000, 10: 28500 } }
    },
    OCA: {
        regional: { sucursal: { 1: 12500, 5: 16000, 10: 21000 }, domicilio: { 1: 15000, 5: 19000, 10: 25000 } },
        nacional: { sucursal: { 1: 16000, 5: 21000, 10: 28000 }, domicilio: { 1: 19800, 5: 26000, 10: 35000 } }
    }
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

function calcularVolumetrico() {
    let ancho = parseFloat(document.getElementById('ancho').value) || 0;
    let alto = parseFloat(document.getElementById('alto').value) || 0;
    let largo = parseFloat(document.getElementById('largo').value) || 0;
    let txtVol = document.getElementById('txtVolumetrico');

    if (ancho > 0 && alto > 0 && largo > 0) {
        let pesoVol = (ancho * alto * largo) / 6000;
        txtVol.innerText = "Volumétrico: " + pesoVol.toFixed(2) + " kg";
        let selectPeso = document.getElementById('pesoPaquete');
        if (pesoVol <= 1) selectPeso.value = "1";
        else if (pesoVol <= 5) selectPeso.value = "5";
        else selectPeso.value = "10";
    } else {
        txtVol.innerText = "";
    }
    calcularCostoFlete();
}

function calcularCostoFlete() {
    let peso = document.getElementById('pesoPaquete').value;
    let inputEnvio = document.getElementById('costoEnvio');
    let zona = document.getElementById('zonaEnvio').value;
    let modalidad = document.getElementById('modalidadEnvio').value;

    if (peso === 'manual') {
        inputEnvio.disabled = false;
        calcular();
        return;
    }
    inputEnvio.disabled = true;
    let tarifaCalculada = TARIFAS[correoSeleccionado][zona][modalidad][peso];
    if (tarifaCalculada) {
        inputEnvio.value = tarifaCalculada.toLocaleString('es-AR');
    }
    calcular();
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
    } else if (esInicial && avisoEl && !pasarelaEl.value.startsWith('mp_')) {
        // Keep notice hidden unless user switched from MP to Inicial
    }

    calcular();
}

function actualizarEnvioTN() {
    const modoEnvio = document.getElementById('envioTNModo');
    const contenedorCosto = document.getElementById('contenedorCostoEnvioTN');
    if (!modoEnvio || !contenedorCosto) return;

    contenedorCosto.style.display = (modoEnvio.value === 'gratis') ? 'block' : 'none';
    calcular();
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
    return val ? parseFloat(val) : 0;
}

function obtenerNumeroDecimal(id) {
    let input = document.getElementById(id);
    if (!input || !input.value) return 0;
    let normalizado = input.value.replace(',', '.').replace(/[^0-9.]/g, '');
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

function calcular() {
    let idCosto = (modoActual === 'logistica')
        ? 'costoProductoLog'
        : (modoActual === 'meli') ? 'costoProductoMeli' : 'costoProductoTN';
    let idMargen = (modoActual === 'logistica')
        ? 'margenGananciaLog'
        : (modoActual === 'meli') ? 'margenGananciaMeli' : 'margenGananciaTN';

    let costoProd = obtenerNumero(idCosto);
    let margen = (modoActual === 'tiendanube') ? obtenerNumeroDecimal(idMargen) : obtenerNumero(idMargen);
    let badge = document.getElementById('badgeEstado');

    let rowComisionTN = document.getElementById('row-comision-tn');
    let rowCuotasTN = document.getElementById('row-cuotas-tn');
    let rowFijoMeli = document.getElementById('row-fijo-meli');
    let rowEnvioDirecto = document.getElementById('row-envio-directo');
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
        document.getElementById('montoFijoMeli').innerText = "$0";
        document.getElementById('montoEnvioDirecto').innerText = "$0";
        document.getElementById('montoAds').innerText = "$0";
        document.getElementById('montoImpuestos').innerText = "$0";
        document.getElementById('porcentajeReal').innerText = "0%";
        badge.style.display = "none";

        if (modoActual === 'logistica') {
            if (rowComisionTN) rowComisionTN.style.display = 'none';
            if (rowCuotasTN) rowCuotasTN.style.display = 'none';
            rowFijoMeli.style.display = 'none';
            rowEnvioDirecto.style.display = 'flex';
            rowAds.style.display = 'none';
            rowImpuestos.style.display = 'none';
            rowGananciaOrganica.style.display = 'none';
            if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
            if (labelEnvioDirecto) labelEnvioDirecto.innerText = 'Costo de Envío Incluido';
            labelGananciaPrincipal.innerText = 'Ganancia Neta';
        } else if (modoActual === 'meli') {
            if (rowComisionTN) rowComisionTN.style.display = 'none';
            if (rowCuotasTN) rowCuotasTN.style.display = 'none';
            rowEnvioDirecto.style.display = 'none';
            rowAds.style.display = 'flex';
            rowImpuestos.style.display = 'flex';
            rowGananciaOrganica.style.display = 'flex';
            if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
            if (labelAds) labelAds.innerText = 'Reserva Publicidad / Product Ads';
            labelGananciaPrincipal.innerText = 'Ganancia Neta (Venta con Ads)';
            if (labelGananciaOrganica) labelGananciaOrganica.innerText = 'Ganancia Neta (Venta Orgánica)';
        } else {
            rowFijoMeli.style.display = 'none';
            rowAds.style.display = 'flex';
            rowImpuestos.style.display = 'flex';
            rowGananciaOrganica.style.display = 'flex';
            if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Pasarela (c/IVA)';
            if (labelAds) labelAds.innerText = 'Reserva Publicidad Meta Ads';
            labelGananciaPrincipal.innerText = 'Ganancia Neta (Venta por Meta Ads)';
            if (labelGananciaOrganica) labelGananciaOrganica.innerText = 'Ganancia Neta (Venta Orgánica / Sin Ads)';
        }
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
        rowImpuestos.style.display = 'none';
        rowGananciaOrganica.style.display = 'none';
        if (labelComisionPrincipal) labelComisionPrincipal.innerText = 'Comisión Plataforma / Servicio';
        if (labelEnvioDirecto) labelEnvioDirecto.innerText = 'Costo de Envío Incluido';
        labelGananciaPrincipal.innerText = 'Ganancia Neta';

        costoEnvioFinal = obtenerNumero('costoEnvio');
        let tipoEnvio = document.getElementById('tipoEnvio').value;
        let subtotalNecesario = costoProd + gananciaObjetivo + costoEnvioFinal;
        
        let tasaComision = 0;
        if (tipoEnvio === 'cr') {
            tasaComision = (correoSeleccionado === 'CA') ? 0.05 : 0.04;
        }

        precioFinal = Math.ceil(subtotalNecesario / (1 - tasaComision));
        comisionMonto = Math.round((precioFinal * tasaComision) * 100) / 100;
        
        gananciaLimpiaAds = precioFinal - comisionMonto - costoEnvioFinal - costoProd;
        document.getElementById('montoEnvioDirecto').innerText = "$" + costoEnvioFinal.toLocaleString('es-AR');

    } else if (modoActual === 'meli') {
        if (rowComisionTN) rowComisionTN.style.display = 'none';
        if (rowCuotasTN) rowCuotasTN.style.display = 'none';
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

        let pctAds = obtenerNumero('porcentajeAds') / 100;
        let pctImpuestos = obtenerNumero('porcentajeImpuestos') / 100;
        let pctMeli = (tipoPub === 'clasica') ? comisionMeliClasica : comisionMeliPremium;

        const txtPorcentaje = document.getElementById('porcentajeComisionMeli');
        if (txtPorcentaje) {
            txtPorcentaje.innerText = (pctMeli * 100).toFixed(1) + "%";
        }

        let descEnvio = (rep === 'verde') ? 0.50 : (rep === 'amarillo') ? 0.40 : 0;
        costoEnvioFinal = baseEnvioMeli * (1 - descEnvio);

        let tasaTotalCargas = pctMeli + pctAds + pctImpuestos;

        if (tasaTotalCargas >= 1) {
            alert("La suma de comisiones, publicidad e impuestos no puede ser igual o mayor al 100%");
            return;
        }

        costoFijoUnidad = 1500;
        let subtotalFijo = costoProd + gananciaObjetivo + costoEnvioFinal + costoFijoUnidad;
        precioFinal = Math.ceil(subtotalFijo / (1 - tasaTotalCargas));

        if (precioFinal >= 33000) {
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
            document.getElementById('displayCostoFijo').innerText = "Exento (>$33k)";
        }

        comisionMonto = Math.round(precioFinal * pctMeli);
        montoAds = Math.round(precioFinal * pctAds);
        montoImpuestos = Math.round(precioFinal * pctImpuestos);

        gananciaLimpiaAds = precioFinal - comisionMonto - costoFijoUnidad - costoEnvioFinal - montoImpuestos - montoAds - costoProd;
        gananciaLimpiaOrganica = gananciaLimpiaAds + montoAds;
    } else {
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
            if (labelEnvioDirecto) labelEnvioDirecto.innerText = 'Costo de Envío Absorbido';
            document.getElementById('montoEnvioDirecto').innerText = "$" + costoEnvioAbsorbido.toLocaleString('es-AR');
        } else {
            rowEnvioDirecto.style.display = 'none';
        }

        gananciaLimpiaAds = precioFinal - comisionMonto - montoComisionTN - montoCuotas - costoEnvioAbsorbido - montoImpuestos - montoAds - costoProd;
        gananciaLimpiaOrganica = gananciaLimpiaAds + montoAds;
    }

    // --- NUEVO: CÁLCULO DE PRECIO DE LISTA (TACHADO) ---
    let pctDescuento = obtenerNumero('porcentajeDescuento');
    let contenedorPrecioLista = document.getElementById('contenedorPrecioLista');
    let precioListaEl = document.getElementById('precioLista');
    let badgeDescuentoEl = document.getElementById('badgeDescuento');

    if (pctDescuento > 0 && pctDescuento < 100) {
        // Al dividir el precioFinal por (1 - %descuento), logramos que al restarle el descuento
        // al precio de lista, el cliente pague exactamente tu precioFinal objetivo.
        let precioLista = Math.ceil(precioFinal / (1 - (pctDescuento / 100)));
        precioListaEl.innerText = "$" + precioLista.toLocaleString('es-AR');
        badgeDescuentoEl.innerText = pctDescuento + "% OFF";
        contenedorPrecioLista.style.display = 'flex';
    } else {
        contenedorPrecioLista.style.display = 'none';
    }
    // -----------------------------------------------------

    let rentabilidadEfectiva = ((gananciaLimpiaAds / costoProd) * 100).toFixed(1);

    document.getElementById('precioPublicado').innerText = "$" + precioFinal.toLocaleString('es-AR');
    document.getElementById('gananciaNeta').innerText = "$" + Math.round(gananciaLimpiaAds).toLocaleString('es-AR');
    document.getElementById('gananciaOrganica').innerText = "$" + Math.round(gananciaLimpiaOrganica).toLocaleString('es-AR');
    document.getElementById('comisionCobrada').innerText = "$" + comisionMonto.toLocaleString('es-AR');
    document.getElementById('montoAds').innerText = "$" + montoAds.toLocaleString('es-AR');
    document.getElementById('montoImpuestos').innerText = "$" + montoImpuestos.toLocaleString('es-AR');
    document.getElementById('porcentajeReal').innerText = rentabilidadEfectiva + "% ";

    badge.style.display = "inline-block";
    if (rentabilidadEfectiva < 25) {
        badge.innerText = "Riesgo";
        badge.className = "badge-status status-low";
    } else if (rentabilidadEfectiva <= 60) {
        badge.innerText = "Saludable";
        badge.className = "badge-status status-good";
    } else {
        badge.innerText = "Excelente";
        badge.className = "badge-status status-great";
    }
}

document.addEventListener('DOMContentLoaded', () => {
    cargarCategoriasMeli();
    calcularCostoFlete();
    actualizarReglasTiendanube();
    actualizarEnvioTN();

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
