// Script d'initialisation  de garage : 
// - lancement de garage
// - création du layout
// - création du user s3
// - création du bucket et affectation des droits

package main

import (
  "bytes"
  "log"
  "os"
  "os/exec"
  "strings"
  "time"
)

func run(cmdName string, args ...string) (string, error) {
  cmd := exec.Command(cmdName, args...)
  var out bytes.Buffer
  cmd.Stdout = &out
  cmd.Stderr = os.Stderr
  err := cmd.Run()
  return strings.TrimSpace(out.String()), err
}


func waitGarageReady(timeout time.Duration) (bool,string,string) {
  deadline := time.Now().Add(timeout)

  for {
    out, err := run("/garage", "-c", "/etc/garage.toml", "status")
    if err == nil {
      lines := strings.Split(out, "\n")
      var nodeId string
      var zone string
      for _, line := range lines {
        line = strings.TrimSpace(line)
        if line == "" || strings.HasPrefix(line, "====") || strings.HasPrefix(line, "ID") {
          continue
        }
        fields := strings.Fields(line)
        if len(fields) > 0 {
          nodeId = fields[0]
          zone   = fields[4]
          log.Printf("données cluster garage (ID/zone):  %s / %s ",nodeId,zone)
          break
        }
      }
      if nodeId == "" {
        log.Fatal("node id not found in status output")
        return false,"",""
      }
      return true,nodeId,zone
    }
    if time.Now().After(deadline) {
      log.Fatalf("garage not ready after %s", timeout)
      return false,"",""
    }
    time.Sleep(500 * time.Millisecond)
  }
  return false,"",""
}

func initGarage(nodeId string) {
  
  var err error
  _, err = run("/garage", "-c", "/etc/garage.toml", "layout", "assign", "-z", "docker", "-c", "1G", nodeId)
  if err != nil {
    log.Fatal("layout assign failed:", err)
    os.Exit(1)
  }
  _, err = run("/garage", "-c", "/etc/garage.toml", "layout", "apply","--version", "1")
  if err != nil {
    log.Fatal("layout apply failed:", err)
    os.Exit(1)
  }
  log.Printf("Layout appliqué")
  _, _ = run("/garage", "-c", "/etc/garage.toml",
    "key", "import", os.Getenv("GARAGE_TILES_USER"), os.Getenv("GARAGE_TILES_SECRET"),
    "-n", "geocaptcha", "--yes")
  log.Printf("... user %s importé",os.Getenv("GARAGE_TILES_USER"))
  _, _ = run("/garage", "-c", "/etc/garage.toml",
    "bucket", "create", os.Getenv("GARAGE_TILES_BUCKET"))
  _, _ = run("/garage", "-c", "/etc/garage.toml",
    "bucket", "allow", "--read", "--write", "--owner", os.Getenv("GARAGE_TILES_BUCKET"),
    "--key", os.Getenv("GARAGE_TILES_USER"))
  log.Printf("... Bucket %s configuré",os.Getenv("GARAGE_TILES_BUCKET"))

}

func main() {
  log.Printf("Lancement de Garage pour initialisation")
  server := exec.Command("/garage", "-c", "/etc/garage.toml","server")
  server.Stdout = os.Stdout
  server.Stderr = os.Stderr
  if err := server.Start(); err != nil {
    log.Fatal(err)
    os.Exit(1)
  }
  log.Println("Attente garage ")
  status, nodeId, zone:= waitGarageReady(30 * time.Second)
  if !status {
    log.Fatal("Garage ne répond pas, abandon...")
    os.Exit(1)
  }

  if zone != "docker" {
    log.Println("Lancement initialisation")
    initGarage(nodeId)
  }else{
    log.Println("Garage déjà initialisé ")
  }

  if err := server.Wait(); err != nil {
    log.Fatalf("Garage sort en erreur: %v", err)
    os.Exit(1)
  }
}