import type { Metadata } from "next";
import { BUSINESS } from "@powerfit/shared";

export const metadata: Metadata = { title: "Términos y condiciones" };

export default function TerminosPage() {
  return (
    <>
      <h1>Términos y condiciones</h1>
      <p>Última actualización: agosto de 2026</p>

      <p>
        Estos términos regulan el uso del sitio web y la aplicación de{" "}
        {BUSINESS.name} ({BUSINESS.tagline}), {BUSINESS.address}. Al crear una
        cuenta aceptas estos términos.
      </p>

      <h2>1. Cuenta</h2>
      <p>
        Debes proporcionar datos veraces y mantener la confidencialidad de tu
        contraseña. Eres responsable de la actividad realizada desde tu cuenta.
      </p>

      <h2>2. Membresías y pagos</h2>
      <ul>
        <li>
          Las membresías se activan tras confirmarse el pago y tienen la vigencia
          indicada en el plan contratado.
        </li>
        <li>
          Los precios se muestran en dólares de los Estados Unidos (USD) e
          incluyen los impuestos aplicables.
        </li>
        <li>
          Salvo indicación en contrario, las membresías no se renuevan de forma
          automática.
        </li>
        <li>
          Las devoluciones se atienden según la política del gimnasio y la
          normativa de defensa del consumidor vigente en Ecuador.
        </li>
      </ul>

      <h2>3. Reserva de clases</h2>
      <ul>
        <li>
          Reservar clases de ciclismo o baloterapia requiere una membresía activa.
        </li>
        <li>Las plazas son limitadas y se asignan por orden de reserva.</li>
        <li>
          Puedes cancelar tu reserva desde la Plataforma antes del inicio de la
          clase. La inasistencia reiterada sin cancelar puede limitar futuras
          reservas.
        </li>
      </ul>

      <h2>4. Normas de uso del local</h2>
      <p>
        El uso de las instalaciones está sujeto al reglamento interno del
        gimnasio, a las indicaciones del personal y a las normas de seguridad e
        higiene. {BUSINESS.name} puede suspender el acceso ante incumplimientos.
      </p>

      <h2>5. Salud</h2>
      <p>
        El entrenamiento físico conlleva riesgos. Declaras estar en condiciones de
        realizar actividad física y te comprometes a informar al personal de
        cualquier condición médica relevante. {BUSINESS.name} no sustituye la
        valoración de un profesional de la salud.
      </p>

      <h2>6. Disponibilidad del servicio</h2>
      <p>
        Procuramos que la Plataforma esté disponible de forma continua, pero puede
        haber interrupciones por mantenimiento o causas ajenas. Los horarios de
        clases pueden modificarse; se avisará por los canales habituales.
      </p>

      <h2>7. Cambios</h2>
      <p>
        Podemos actualizar estos términos. Los cambios relevantes se comunicarán a
        través de la Plataforma.
      </p>

      <h2>8. Contacto</h2>
      <p>
        Instagram{" "}
        <a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer">
          {BUSINESS.instagramHandle}
        </a>{" "}
        · {BUSINESS.address}
      </p>
    </>
  );
}
