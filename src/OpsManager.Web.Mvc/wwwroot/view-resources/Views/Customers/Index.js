(function(){
  function headers(){
    var h={'Content-Type':'application/json'};
    var token=abp.security.antiForgery.getToken(); if(token){ h[abp.security.antiForgery.tokenHeaderName]=token; }
    if(abp.session && abp.session.tenantId){ h['Abp.TenantId']=abp.session.tenantId; }
    return h;
  }

  function post(u,d){
    return fetch(abp.appPath+u,{method:'POST',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function get(u, params){
    const queryString = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetch(abp.appPath+u+queryString,{method:'GET',headers:headers()})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function loadDestinations(){
    return get('api/services/app/Destination/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>r.result.items||r.result||[]);
  }

  function loadProducts(){
    return get('api/services/app/Product/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>r.result.items||r.result||[]);
  }

  function loadCustomers(listId){
    const params = {skipCount:0, maxResultCount:200};
    if(listId) params.listId = listId;
    return get('api/services/app/Customer/GetList', params)
      .then(r=>r.result.items||r.result||[]);
  }

  function fillDestinations(selectId){
    return loadDestinations().then(items=>{
      var sel = document.getElementById(selectId); if(!sel) return;
      sel.innerHTML = '<option value="">'+abp.localization.localize('All','OpsManager')+'</option>';
      items.forEach(d=>{ var o=document.createElement('option'); o.value=d.id; o.textContent=d.name; sel.appendChild(o); });
      var saved = localStorage.getItem('selectedDestinationId');
      if(saved && sel.id==='DestinationFilter'){ sel.value = saved; }
    }).catch(e=>{ console.error('Load dest error:',e); abp.message.error('Failed to load destinations'); });
  }
  function fillDestinationsForCreate(){
    return loadDestinations().then(items=>{
      var sel = document.getElementById('DestinationSelect'); if(!sel) return;
      sel.innerHTML = '<option value="">'+abp.localization.localize('NotSelected','OpsManager')+'</option>';
      items.forEach(d=>{ var o=document.createElement('option'); o.value=d.id; o.textContent=d.name; sel.appendChild(o); });
      var saved = localStorage.getItem('selectedDestinationId'); if(saved){ sel.value = saved; }
    }).catch(e=>{ console.error('Load dest create error:',e); abp.message.error('Failed to load destinations'); });
  }
  function fillProducts(){
    return loadProducts().then(items=>{
      var sel = document.getElementById('ProductSelect'); if(!sel) return;
      sel.innerHTML = '';
      items.forEach(p=>{ var o=document.createElement('option'); o.value=p.id; o.textContent=p.name + ' ('+(p.type||'')+')'; sel.appendChild(o); });
    }).catch(e=>{ console.error('Load products error:',e); abp.message.error('Failed to load products'); });
  }

  function renderCustomers(items){
    var tbody = document.querySelector('#CustomersTable tbody');
    if(!tbody) return;
    tbody.innerHTML = '';
    items.forEach(c=>{
      var tr = document.createElement('tr');
      function td(txt){ var d=document.createElement('td'); d.textContent = txt||''; return d; }
      tr.appendChild(td(c.name + ' ' + (c.surName||'')));
      tr.appendChild(td(c.listId||''));
      var actions = document.createElement('td');
      var btn = document.createElement('button'); btn.className='btn btn-sm btn-secondary'; btn.textContent = 'Assign Product';
      btn.addEventListener('click', function(){ openAssignProduct(c.id); });
      actions.appendChild(btn);
      tr.appendChild(actions);
      tbody.appendChild(tr);
    });
  }

  function refresh(){
    var filter = document.getElementById('DestinationFilter').value || null;
    localStorage.setItem('selectedDestinationId', filter||'');
    loadCustomers(filter).then(renderCustomers).catch(e=>{ console.error('Load cust error:',e); abp.message.error('Failed to load customers'); });
  }

  function wire(){
    var createBtn = document.getElementById('CreateCustomerBtn');
    if(!createBtn) return;
    createBtn.addEventListener('click', function(){
      fillDestinationsForCreate().then(function(){
        document.getElementById('CustomerCreateForm').reset();
        new bootstrap.Modal(document.getElementById('CustomerCreateModal')).show();
      });
    });
    var saveBtn = document.getElementById('SaveCustomerBtn');
    if(!saveBtn) return;
    saveBtn.addEventListener('click', function(){
      var form = document.getElementById('CustomerCreateForm');
      if(!form.Name.value){ abp.message.warn('Name is required'); return; }
      var data = {
        name: form.Name.value,
        surName: form.SurName.value||null,
        listId: form.DestinationSelect.value || null
      };
      saveBtn.disabled=true;
      post('api/services/app/Customer/Create', data).then(function(){
        var modal=bootstrap.Modal.getInstance(document.getElementById('CustomerCreateModal'));
        if(modal) modal.hide();
        form.reset();
        refresh();
        abp.message.success('Customer created successfully');
      }).catch(e=>{ console.error('Create error:', e); abp.message.error(e.error?.message || 'Failed to create customer'); })
      .finally(()=>{ saveBtn.disabled=false; });
    });
    var destFilter=document.getElementById('DestinationFilter');
    if(destFilter) destFilter.addEventListener('change', refresh);
  }

  function openAssignProduct(customerId){
    document.getElementById('AssignCustomerId').value = customerId;
    fillProducts().then(function(){
      document.getElementById('AssignProductForm').reset();
      document.getElementById('AssignCustomerId').value = customerId;
      new bootstrap.Modal(document.getElementById('AssignProductModal')).show();
    });
  }

  function init(){
    fillDestinations('DestinationFilter').then(refresh);
    wire();

    var assignBtn=document.getElementById('AssignProductBtn');
    if(!assignBtn) return;
    assignBtn.addEventListener('click', function(){
      var form = document.getElementById('AssignProductForm');
      var customerId = document.getElementById('AssignCustomerId').value;
      var productId = form.ProductSelect.value;
      if(!productId){ abp.message.warn('Please select a product'); return; }
      var productName = form.ProductSelect.selectedOptions[0]?.textContent || '';
      var quantity = parseInt(form.Quantity.value)||1;
      assignBtn.disabled=true;
      post('api/services/app/Customer/AssignProduct', {customerId, productId, productName, quantity}).then(function(){
        var modal=bootstrap.Modal.getInstance(document.getElementById('AssignProductModal'));
        if(modal) modal.hide();
        form.reset();
        abp.message.success('Product assigned successfully');
        refresh();
      }).catch(e=>{ console.error('Assign error:', e); abp.message.error(e.error?.message || 'Failed to assign product'); })
      .finally(()=>{ assignBtn.disabled=false; });
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();