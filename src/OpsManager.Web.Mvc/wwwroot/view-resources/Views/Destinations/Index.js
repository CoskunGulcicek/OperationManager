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
    get('api/services/app/Destination/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var items=r.result.items||r.result||[];
        var tb=document.querySelector('#DestinationsTable tbody');
        if(!tb) return;
        tb.innerHTML='';
        items.forEach(x=>{
          var tr=document.createElement('tr');
          ['name','location','description'].forEach(k=>{
            var td=document.createElement('td');
            td.textContent=x[k]||'';
            tr.appendChild(td);
          });
          tr.appendChild(document.createElement('td'));
          tb.appendChild(tr);
        });
      })
      .catch(e=>{ 
        console.error('Load error:', e); 
        abp.message.error(e.error?.message || 'Failed to load destinations'); 
      });
  }

  function wire(){
    var createBtn = document.getElementById('CreateDestinationBtn');
    if(!createBtn) return;
    createBtn.addEventListener('click', function(){
      document.getElementById('DestinationCreateForm').reset();
      new bootstrap.Modal(document.getElementById('DestinationCreateModal')).show();
    });
    var saveBtn = document.getElementById('SaveDestinationBtn');
    if(!saveBtn) return;
    saveBtn.addEventListener('click', function(){
      var f=document.getElementById('DestinationCreateForm');
      if(!f.Name.value){ abp.message.warn('Name is required'); return; }
      var data={
        name:f.Name.value,
        location:f.Location.value||null,
        description:f.Description.value||null,
        isDefault: f.IsDefault.checked
      };
      saveBtn.disabled=true;
      post('api/services/app/Destination/Create', data)
        .then(function(response){
          var modal=bootstrap.Modal.getInstance(document.getElementById('DestinationCreateModal'));
          if(modal) modal.hide();
          f.reset();
          load();
          abp.message.success('Destination created successfully');
        })
        .catch(e=>{ 
          console.error('Create error:', e); 
          abp.message.error(e.error?.message || 'Failed to create destination'); 
        })
        .finally(()=>{ saveBtn.disabled=false; });
    });
  }
  document.addEventListener('DOMContentLoaded', function(){ wire(); load(); });
})();