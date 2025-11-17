(function(){
    function headers(){
        var h = {
            'Content-Type': 'application/json'
        };
        var token = abp.security.antiForgery.getToken();
        if(token){ h[abp.security.antiForgery.tokenHeaderName] = token; }
        if(abp.session && abp.session.tenantId){ h['Abp.TenantId'] = abp.session.tenantId; }
        return h;
    }

    const postJson = function(url, data){
        return fetch(abp.appPath + url, {
            method: 'POST',
            headers: headers(),
            body: JSON.stringify(data||{})
        }).then(r=>{
            if(!r.ok) return r.text().then(txt=>{ 
                try{ return Promise.reject(JSON.parse(txt)); } 
                catch(e){ return Promise.reject({error:{message:txt}}); }
            });
            return r.json();
        });
    };

    const getJson = function(url, params){
        const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
        return fetch(abp.appPath + url + queryString, {
            method: 'GET',
            headers: headers()
        }).then(r=>{
            if(!r.ok) return r.text().then(txt=>{ 
                try{ return Promise.reject(JSON.parse(txt)); } 
                catch(e){ return Promise.reject({error:{message:txt}}); }
            });
            return r.json();
        });
    };

    function byId(id){ return document.getElementById(id); }

    function renderRows(tableId, rows, map){
        const tbody = document.querySelector('#'+tableId+' tbody');
        if(!tbody) return;
        tbody.innerHTML = '';
        rows.forEach(r=>{
            const tr = document.createElement('tr');
            map(r).forEach(cell=>{
                const td = document.createElement('td');
                td.textContent = cell;
                tr.appendChild(td);
            });
            tbody.appendChild(tr);
        });
    }

    function loadProducts(){
        getJson('api/services/app/Product/GetList', {skipCount:0, maxResultCount:50})
            .then(resp=>{
                const items = resp.result.items || resp.result || [];
                renderRows('ProductsTable', items, p=>[p.name, p.type||'', '']);
            })
            .catch(e=>{ 
                console.error('Load products error:', e); 
                abp.message.error(e.error?.message || 'Failed to load products'); 
            });
    }

    function loadDestinations(){
        getJson('api/services/app/Destination/GetList', {skipCount:0, maxResultCount:50})
            .then(resp=>{
                const items = resp.result.items || resp.result || [];
                renderRows('DestinationsTable', items, d=>[d.name, d.location||'', d.description||'', '']);
            })
            .catch(e=>{ 
                console.error('Load destinations error:', e); 
                abp.message.error(e.error?.message || 'Failed to load destinations'); 
            });
    }

    function loadCustomers(){
        getJson('api/services/app/Customer/GetList', {skipCount:0, maxResultCount:50})
            .then(resp=>{
                const items = resp.result.items || resp.result || [];
                renderRows('CustomersTable', items, c=>[c.name + ' ' + (c.surName||''), c.listId||'', '']);
            })
            .catch(e=>{ 
                console.error('Load customers error:', e); 
                abp.message.error(e.error?.message || 'Failed to load customers'); 
            });
    }

    // Export functions for use in other scripts
    window.OpsManagerShared = {
        postJson: postJson,
        getJson: getJson,
        loadProducts: loadProducts,
        loadDestinations: loadDestinations,
        loadCustomers: loadCustomers
    };

    document.addEventListener('DOMContentLoaded', function(){
        if(document.getElementById('ProductsTable')) loadProducts();
        if(document.getElementById('DestinationsTable')) loadDestinations();
        if(document.getElementById('CustomersTable')) loadCustomers();
    });
})();