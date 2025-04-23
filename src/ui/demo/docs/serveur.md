---

layout: docs.njk
title: GéoCaptcha - Documentation

---

# Coté serveur : vérification du token

Faites une requête via l’API pour vérifier la validité du token GéoCaptcha

- Méthode : `GET`
- URL : `/challenge/{token}/validation`
- Entêtes HTTP : `X-App-Id` et `X-Api-Key` (nous contacter pour obtenir vos identifiants)

<pre><code class="language-php">// exemple en PHP
$baseUrl = "https://geocaptcha.ign.fr/api/v1/challenge";

if (isset($_POST["geocaptchaToken"])) {
  $token = $_POST["geocaptchaToken"];
  $url = "$baseUrl/$token/validation";

  $curl = curl_init($url);
  curl_setopt($curl, CURLOPT_RETURNTRANSFER, true);
  curl_setopt($curl, CURLOPT_HTTPHEADER, [
    'X-App-Id: <mark>&lt;votre-app-id></mark>',
    'X-Api-Key: <mark>&lt;votre-api-key></mark>'
  ]);
  $response = curl_exec($curl);

  $json = json_decode($response, true);

  // test returned value
  if ($json["success"]) {
    // captcha ok
  } else {
    // captcha nok
  }
}</code></pre>
