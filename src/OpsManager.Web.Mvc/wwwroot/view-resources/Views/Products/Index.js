(function(){
  var PRODUCT_CATEGORIES = ['Sebze','Paket','Sos','İçecek'];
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
    get('api/services/app/Product/GetList', {skipCount:0, maxResultCount:200})
      .then(r=>{
        var items=r.result.items||r.result||[];
        var tb=document.querySelector('#ProductsTable tbody');
        if(!tb) return;
        tb.innerHTML='';
        items.forEach(x=>{
          var tr=document.createElement('tr');
          var td1=document.createElement('td'); td1.textContent=x.name||''; tr.appendChild(td1);
          var td2=document.createElement('td'); td2.textContent=x.category||'-'; tr.appendChild(td2);
          var actionsTd=document.createElement('td');
          var editBtn=document.createElement('button');
          editBtn.className='btn btn-sm btn-primary me-1';
          editBtn.textContent='Düzelt';
          editBtn.addEventListener('click', function(){ openEditModal(x.id); });
          actionsTd.appendChild(editBtn);
          var deleteBtn=document.createElement('button');
          deleteBtn.className='btn btn-sm btn-danger';
          deleteBtn.textContent='Sil';
          deleteBtn.addEventListener('click', function(){ deleteProduct(x.id); });
          actionsTd.appendChild(deleteBtn);
          tr.appendChild(actionsTd);
          tb.appendChild(tr);
        });
      })
      .catch(e=>{ 
        console.error('Load error:', e); 
        abp.message.error(e.error?.message || 'Failed to load products'); 
      });
  }

  function openEditModal(id){
    console.log('Loading product with id:', id);
    // ABP'de Get metodları GET request ile query string ile çağrılır
    get('api/services/app/Product/Get', {id: id})
      .then(r=>{
        console.log('Get response:', r);
        // ABP response format: {result: {...}, success: true} veya direkt DTO
        var product = r.result || r;
        if(!product || !product.id){
          console.error('Invalid product data:', product, 'Full response:', r);
          abp.message.error('Invalid product data received');
          return;
        }
        var form=document.getElementById('ProductEditForm');
        if(!form){
          console.error('ProductEditForm not found');
          abp.message.error('Form not found');
          return;
        }
        form.Id.value=product.id;
        form.Name.value=product.name||'';
        form.Category.value=product.category||'';
        new bootstrap.Modal(document.getElementById('ProductEditModal')).show();
      })
      .catch(e=>{
        console.error('Get error:', e);
        var errorMsg = e.error?.message || e.message || 'Failed to load product';
        abp.message.error(errorMsg);
      });
  }

  function deleteProduct(id){
    abp.message.confirm('Bu ürünü silmek istediğinizden emin misiniz?', 'Onay', function(isConfirmed){
      if(!isConfirmed) return;
      console.log('Deleting product with id (service proxy):', id);
      abp.services.app.product.delete({ id: id })
        .then(function(response){
          console.log('Delete response:', response);
          load();
          abp.message.success('Product deleted successfully');
        })
        .catch(e=>{
          console.error('Delete error:', e);
          var errorMsg = e.error?.message || e.message || 'Failed to delete product';
          abp.message.error(errorMsg);
        });
    });
  }

  function wire(){
    var createBtn = document.getElementById('CreateProductBtn');
    if(!createBtn) return;
    createBtn.addEventListener('click', function(){
      var form=document.getElementById('ProductCreateForm');
      form.reset();
      if(form.Category) form.Category.value='';
      new bootstrap.Modal(document.getElementById('ProductCreateModal')).show();
    });
    var saveBtn = document.getElementById('SaveProductBtn');
    if(!saveBtn) return;
    saveBtn.addEventListener('click', function(){
      var f=document.getElementById('ProductCreateForm');
      if(!f.Name.value){ abp.message.warn('Name is required'); return; }
      if(!f.Category.value){ abp.message.warn('Kategori seçmelisiniz'); return; }
      if(PRODUCT_CATEGORIES.indexOf(f.Category.value) === -1){ abp.message.warn('Kategori geçerli değil'); return; }
      var data={
        name:f.Name.value,
        category:f.Category.value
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
    var updateBtn = document.getElementById('UpdateProductBtn');
    if(!updateBtn) return;
    updateBtn.addEventListener('click', function(){
      var f=document.getElementById('ProductEditForm');
      if(!f.Name.value){ abp.message.warn('Name is required'); return; }
      if(!f.Category.value){ abp.message.warn('Kategori seçmelisiniz'); return; }
      if(PRODUCT_CATEGORIES.indexOf(f.Category.value) === -1){ abp.message.warn('Kategori geçerli değil'); return; }
      var data={
        id:f.Id.value,
        name:f.Name.value,
        category:f.Category.value
      };
      console.log('Updating product with data:', data);
      updateBtn.disabled=true;
      put('api/services/app/Product/Update', data)
        .then(function(response){
          console.log('Update response:', response);
          var modal=bootstrap.Modal.getInstance(document.getElementById('ProductEditModal'));
          if(modal) modal.hide();
          f.reset();
          load();
          abp.message.success('Product updated successfully');
        })
        .catch(e=>{ 
          console.error('Update error:', e); 
          var errorMsg = e.error?.message || e.message || 'Failed to update product';
          abp.message.error(errorMsg);
        })
        .finally(()=>{ updateBtn.disabled=false; });
    });
  }
  document.addEventListener('DOMContentLoaded', function(){ wire(); load(); });
})();