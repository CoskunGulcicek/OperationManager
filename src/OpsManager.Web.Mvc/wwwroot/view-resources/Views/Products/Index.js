(function(){
  function headers(){
    var h={'Content-Type':'application/json'};
    var token=abp.security.antiForgery.getToken();
    if(token){ h[abp.security.antiForgery.tokenHeaderName]=token; }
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

  function load(){
    get('api/services/app/Product/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var items=r.result.items||r.result||[];
        var tb=document.querySelector('#ProductsTable tbody');
        if(!tb) return;
        tb.innerHTML='';
        items.forEach(x=>{
          var tr=document.createElement('tr');
          var td1=document.createElement('td'); td1.textContent=x.name||''; tr.appendChild(td1);
          var td2=document.createElement('td'); td2.textContent=x.type||''; tr.appendChild(td2);
          tr.appendChild(document.createElement('td'));
          tb.appendChild(tr);
        });
      })
      .catch(e=>{ 
        console.error('Load error:', e); 
        abp.message.error(e.error?.message || 'Failed to load products'); 
      });
  }

  function wire(){
    var createBtn = document.getElementById('CreateProductBtn');
    if(!createBtn) return;
    createBtn.addEventListener('click', function(){
      document.getElementById('ProductCreateForm').reset();
      new bootstrap.Modal(document.getElementById('ProductCreateModal')).show();
    });
    var saveBtn = document.getElementById('SaveProductBtn');
    if(!saveBtn) return;
    saveBtn.addEventListener('click', function(){
      var f=document.getElementById('ProductCreateForm');
      if(!f.Name.value){ abp.message.warn('Name is required'); return; }
      var data={
        name:f.Name.value,
        type:f.Type.value||null
      };
      saveBtn.disabled=true;
      post('api/services/app/Product/Create', data)
        .then(function(response){
          var modal=bootstrap.Modal.getInstance(document.getElementById('ProductCreateModal'));
          if(modal) modal.hide();
          f.reset();
          load();
          abp.message.success('Product created successfully');
        })
        .catch(e=>{ 
          console.error('Create error:', e); 
          abp.message.error(e.error?.message || 'Failed to create product'); 
        })
        .finally(()=>{ saveBtn.disabled=false; });
    });
  }
  document.addEventListener('DOMContentLoaded', function(){ wire(); load(); });
})();