/* Minimal compatibility for older WebKit/PS4. Non-invasive to the existing site. */
(function(){'use strict';
if(!Object.assign){Object.assign=function(target){if(target===null||typeof target==='undefined')throw TypeError("assign target");var o=Object(target);for(var i=1;i<arguments.length;i++){var source=arguments[i];if(source)for(var k in source)if(Object.prototype.hasOwnProperty.call(source,k))o[k]=source[k]}return o}}
if(!Array.prototype.find){Array.prototype.find=function(fn,ctx){for(var i=0;i<this.length;i++)if(fn.call(ctx,this[i],i,this))return this[i]}}
if(!String.prototype.includes){String.prototype.includes=function(s,from){return this.indexOf(s,from||0)!==-1}}
})();
