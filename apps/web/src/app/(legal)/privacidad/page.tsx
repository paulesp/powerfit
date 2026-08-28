import type { Metadata } from "next";
import { BUSINESS } from "@powerfit/shared";

export const metadata: Metadata = { title: "Política de privacidad" };

export default function PrivacidadPage() {
  return (
    <>
      <h1>Política de privacidad</h1>
      <p>Última actualización: agosto de 2026</p>

      <p>
        Esta política explica qué datos personales trata {BUSINESS.name}{" "}
        ({BUSINESS.tagline}), con domicilio en {BUSINESS.address}, a través de su
        sitio web y aplicación (la &laquo;Plataforma&raquo;), y con qué fines.
      </p>

      <h2>1. Datos que recopilamos</h2>
      <ul>
        <li>
          <strong>Cuenta:</strong> nombre, correo electrónico y, si inicias sesión
          con Google o Apple, el identificador y la foto de perfil que ese
          proveedor nos comparte.
        </li>
        <li>
          <strong>Membresía y reservas:</strong> plan contratado, fechas de
          vigencia, clases reservadas y asistencia.
        </li>
        <li>
          <strong>Pagos:</strong> monto, fecha, método y referencia de la
          transacción. Los datos de la tarjeta los procesa la pasarela de pago;
          {" "}
          {BUSINESS.name} no los almacena.
        </li>
        <li>
          <strong>Datos técnicos:</strong> los necesarios para mantener tu sesión
          iniciada de forma segura.
        </li>
      </ul>

      <h2>2. Para qué usamos tus datos</h2>
      <ul>
        <li>Crear y gestionar tu cuenta e iniciar sesión.</li>
        <li>Activar y renovar tu membresía y procesar tus pagos.</li>
        <li>Gestionar tus reservas de clases y el control de acceso al local.</li>
        <li>Enviarte información operativa sobre tu membresía o tus reservas.</li>
        <li>Cumplir obligaciones legales y contables.</li>
      </ul>

      <h2>3. Con quién se comparten</h2>
      <p>
        Solo con los proveedores necesarios para operar la Plataforma: el
        proveedor de base de datos y autenticación (Supabase), el de alojamiento
        (Netlify) y la pasarela de pagos. No vendemos ni cedemos tus datos a
        terceros con fines publicitarios.
      </p>

      <h2>4. Inicio de sesión con Google y Apple</h2>
      <p>
        Si eliges estas opciones, el proveedor nos entrega tu correo y nombre para
        crear tu cuenta. El uso de la información recibida de las APIs de Google se
        ajusta a la{" "}
        <a
          href="https://developers.google.com/terms/api-services-user-data-policy"
          target="_blank"
          rel="noopener noreferrer"
        >
          Política de Datos de Usuario de los Servicios de API de Google
        </a>
        , incluidos sus requisitos de uso limitado.
      </p>

      <h2>5. Conservación</h2>
      <p>
        Conservamos tus datos mientras tu cuenta esté activa y, después, el tiempo
        que exijan las obligaciones legales y contables. Puedes solicitar la
        eliminación de tu cuenta.
      </p>

      <h2>6. Tus derechos</h2>
      <p>
        Puedes acceder, rectificar o eliminar tus datos, y oponerte a su
        tratamiento, escribiendo a través de nuestros canales de contacto. También
        puedes gestionar buena parte de tu información desde tu perfil en la
        Plataforma.
      </p>

      <h2>7. Contacto</h2>
      <p>
        Para cualquier consulta sobre esta política o sobre tus datos, contáctanos
        por Instagram{" "}
        <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">
          {BUSINESS.instagramHandle}
        </a>{" "}
        o de forma presencial en {BUSINESS.address}.
      </p>
    </>
  );
}
