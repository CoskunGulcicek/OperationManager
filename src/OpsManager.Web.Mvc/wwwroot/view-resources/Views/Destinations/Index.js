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

  function put(u,d){
    return fetch(abp.appPath+u,{method:'PUT',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        return r.json();
      });
  }

  function del(u,d){
    return fetch(abp.appPath+u,{method:'DELETE',headers:headers(),body:JSON.stringify(d||{})})
      .then(r=>{
        if(!r.ok) return r.text().then(txt=>{ 
          try{ return Promise.reject(JSON.parse(txt)); } 
          catch(e){ return Promise.reject({error:{message:txt}}); }
        });
        // Delete işlemi için response boş olabilir
        if(r.status === 204 || r.status === 200){
          return r.text().then(txt=>txt ? JSON.parse(txt) : {});
        }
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
          var actionsTd=document.createElement('td');
          var editBtn=document.createElement('button');
          editBtn.className='btn btn-sm btn-primary me-1';
          editBtn.textContent='Düzelt';
          editBtn.addEventListener('click', function(){ openEditModal(x.id); });
          actionsTd.appendChild(editBtn);
          var deleteBtn=document.createElement('button');
          deleteBtn.className='btn btn-sm btn-danger';
          deleteBtn.textContent='Sil';
          deleteBtn.addEventListener('click', function(){ deleteDestination(x.id); });
          actionsTd.appendChild(deleteBtn);
          tr.appendChild(actionsTd);
          tb.appendChild(tr);
        });
      })
      .catch(e=>{ 
        console.error('Load error:', e); 
        abp.message.error(e.error?.message || 'Failed to load destinations'); 
      });
  }

  function openEditModal(id){
    console.log('Loading destination with id:', id);
    // ABP'de Get metodları GET request ile query string ile çağrılır
    get('api/services/app/Destination/Get', {id: id})
      .then(r=>{
        console.log('Get response:', r);
        // ABP response format: {result: {...}, success: true} veya direkt DTO
        var destination = r.result || r;
        if(!destination || !destination.id){
          console.error('Invalid destination data:', destination, 'Full response:', r);
          abp.message.error('Invalid destination data received');
          return;
        }
        var form=document.getElementById('DestinationEditForm');
        if(!form){
          console.error('DestinationEditForm not found');
          abp.message.error('Form not found');
          return;
        }
        form.Id.value=destination.id;
        form.Name.value=destination.name||'';
        form.Location.value=destination.location||'';
        form.Description.value=destination.description||'';
        form.IsDefault.checked=destination.isDefault||false;
        new bootstrap.Modal(document.getElementById('DestinationEditModal')).show();
      })
      .catch(e=>{
        console.error('Get error:', e);
        var errorMsg = e.error?.message || e.message || 'Failed to load destination';
        abp.message.error(errorMsg);
      });
  }

  function deleteDestination(id){
    abp.message.confirm('Bu destinasyonu silmek istediğinizden emin misiniz?', 'Onay', function(isConfirmed){
      if(!isConfirmed) return;
      console.log('Deleting destination with id:', id);
      // ABP'de Delete metodları POST ile çağrılır
      post('api/services/app/Destination/Delete', {id: id})
        .then(function(response){
          console.log('Delete response:', response);
          load();
          abp.message.success('Destination deleted successfully');
        })
        .catch(e=>{
          console.error('Delete error:', e);
          var errorMsg = e.error?.message || e.message || 'Failed to delete destination';
          abp.message.error(errorMsg);
        });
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
    var updateBtn = document.getElementById('UpdateDestinationBtn');
    if(!updateBtn) return;
    updateBtn.addEventListener('click', function(){
      var f=document.getElementById('DestinationEditForm');
      if(!f.Name.value){ abp.message.warn('Name is required'); return; }
      var data={
        id:f.Id.value,
        name:f.Name.value,
        location:f.Location.value||null,
        description:f.Description.value||null,
        isDefault: f.IsDefault.checked
      };
      console.log('Updating destination with data:', data);
      updateBtn.disabled=true;
      put('api/services/app/Destination/Update', data)
        .then(function(response){
          console.log('Update response:', response);
          var modal=bootstrap.Modal.getInstance(document.getElementById('DestinationEditModal'));
          if(modal) modal.hide();
          f.reset();
          load();
          abp.message.success('Destination updated successfully');
        })
        .catch(e=>{ 
          console.error('Update error:', e); 
          var errorMsg = e.error?.message || e.message || 'Failed to update destination';
          abp.message.error(errorMsg);
        })
        .finally(()=>{ updateBtn.disabled=false; });
    });
  }
  document.addEventListener('DOMContentLoaded', function(){ wire(); load(); });
})();