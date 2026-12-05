// Keeps the copyright year current even if the site has not been rebuilt.
(function () {
  var year = String(new Date().getFullYear());
  var spots = document.querySelectorAll('.copyright-year');
  for (var i = 0; i < spots.length; i++) spots[i].textContent = year;
})();
