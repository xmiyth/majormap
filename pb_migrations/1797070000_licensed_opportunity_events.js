migrate(function(app) {
  var collection=app.findCollectionByNameOrId('opportunities');
  var field=collection.fields.getByName('category');
  if(field.values.indexOf('Events')<0)field.values=field.values.concat(['Events']);
  app.save(collection);
},function(){throw new Error('Preserve imported event records; restore a backup to roll back.');});
