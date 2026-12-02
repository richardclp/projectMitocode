package com.biblioteca.service.impl;

import com.biblioteca.exception.ModelNotFoundException;
import com.biblioteca.repo.IGenericRepo;
import com.biblioteca.service.ICRUD;

import java.lang.reflect.Method;
import java.util.List;

public abstract class CRUDImpl<T, ID> implements ICRUD<T, ID> {

    protected abstract IGenericRepo<T, ID> getRepo();

    @Override
    public T save(T t) throws Exception {
        return getRepo().save(t);
    }

    @Override
    public T update(ID id, T t) throws Exception {
        var _ = this.findById(id);

        // Java API Reflection para asignar dinámicamente el id de la entidad antes de guardar
        Method setIdMethod = t.getClass().getMethod("setId", id.getClass());
        setIdMethod.invoke(t, id);

        return getRepo().save(t);
    }

    @Override
    public List<T> findAll() throws Exception {
        return getRepo().findAll();
    }

    @Override
    public T findById(ID id) throws Exception {
        return getRepo().findById(id)
                .orElseThrow(() -> new ModelNotFoundException("ID NOT FOUND: " + id));
    }

    @Override
    public void delete(ID id) throws Exception {
        var _ = this.findById(id);
        getRepo().deleteById(id);
    }
}
